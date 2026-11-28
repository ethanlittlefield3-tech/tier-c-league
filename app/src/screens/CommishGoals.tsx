import { useState } from 'preact/hooks';
import { LANES, type Lane } from '@tcl/engine';
import { useAll } from '../data/hooks.ts';
import type { Me, Trouble } from '../data/identity.ts';
import { loadData } from '../data/load.ts';
import { whyOf } from '../data/why.ts';
import { Field } from '../ui/parts.tsx';

const TROUBLE: Record<Trouble, string> = {
  'not-open': 'The league is not open yet.',
  offline: 'No answer from the league. Check your signal and try again.',
  refused: 'The league said no: goals can only be changed by the commish, while the season is on.',
};

const LANE_NAMES: Record<Lane, string> = { mind: 'Mind', body: 'Body', wildcard: 'Wildcard' };

type Goals = Partial<Record<Lane, { text?: string; version?: number }>>;

/** What changed, for the league log: `Body "Gym" → "A swim"`. */
export function goalChanges(before: Goals | null, after: Record<Lane, string>): string[] {
  return LANES.filter((lane) => (before?.[lane]?.text ?? '') !== after[lane].trim()).map((lane) => `${LANE_NAMES[lane]} "${before?.[lane]?.text ?? ''}" → "${after[lane].trim()}"`);
}

/**
 * Commish tools, a player's goals (the commish's request, 2026-11-28):
 * goals lock for the season, and a mid-season swap needs a majority vote
 * (SCOPE.md, "Goal rules"). Once the group agrees, the commish makes the
 * change here, with the reason. It goes in the league log, with what
 * changed. Days already logged keep what they scored.
 */
export function CommishGoals(props: { me: Me; seasonId: string; members: string[] }) {
  const players = useAll<{ displayName?: string }>(`leagues/${props.me.league}/players`);
  const rosters = useAll<{ goals?: Goals }>(`leagues/${props.me.league}/seasons/${props.seasonId}/roster`);
  const [player, setPlayer] = useState('');
  // Only what the commish has typed: each field shows the saved goal until then, even if it loads late.
  const [edits, setEdits] = useState<Partial<Record<Lane, string>>>({});
  const [why, setWhy] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ error: boolean; text: string } | null>(null);

  const people = players.docs.filter((found) => props.members.includes(found.id));
  const nameOf = (id: string) => people.find((found) => found.id === id)?.data.displayName ?? 'Player';
  const current = rosters.docs.find((found) => found.id === player)?.data.goals ?? null;
  const texts: Record<Lane, string> = { mind: edits.mind ?? current?.mind?.text ?? '', body: edits.body ?? current?.body?.text ?? '', wildcard: edits.wildcard ?? current?.wildcard?.text ?? '' };
  const changes = player ? goalChanges(current, texts) : [];

  const pick = (id: string) => {
    setPlayer(id);
    setNote(null);
    setEdits({});
  };

  const save = (event: Event) => {
    event.preventDefault();
    if (busy || !player || changes.length === 0) return;
    if (LANES.some((lane) => texts[lane].trim().length === 0)) return setNote({ error: true, text: 'Each lane needs a goal.' });
    if (why.trim().length === 0) return setNote({ error: true, text: 'A reason is required, like the vote that agreed it. The whole league sees it.' });
    setBusy(true);
    setNote(null);
    const reason = `Changed ${nameOf(player)}'s goals: ${changes.join(', ')}. Why: ${why.trim()}`;
    void loadData()
      .then((api) => api.editGoals(props.me, props.seasonId, player, texts, current, reason))
      .then(() => {
        setNote({ error: false, text: 'Saved, and in the league log.' });
        setEdits({});
        setWhy('');
      })
      .catch((failure: unknown) => setNote({ error: true, text: TROUBLE[whyOf(failure)] }))
      .finally(() => setBusy(false));
  };

  return (
    <form class="panel" onSubmit={save} noValidate aria-labelledby="goals-edit-title">
      <h2 id="goals-edit-title">Players' goals</h2>
      <p class="panel-text">Goals lock for the season; a swap needs a majority vote. Once the group agrees, change them here. Days already logged keep what they scored.</p>

      <p class="setup-label">
        <label for="goals-player">Whose goals</label>
      </p>
      <select id="goals-player" class="setup-select" value={player} onChange={(event) => pick(event.currentTarget.value)}>
        <option value="">Pick a player</option>
        {people.map(({ id, data }) => (
          <option value={id}>{data.displayName ?? 'Player'}</option>
        ))}
      </select>

      {player && (
        <>
          {LANES.map((lane) => (
            <Field id={`goals-${lane}`} label={LANE_NAMES[lane]} value={texts[lane]} onInput={(text) => setEdits({ ...edits, [lane]: text })} maxLength={60} />
          ))}
          <Field id="goals-why" label="Why" value={why} onInput={setWhy} maxLength={200} placeholder="Like: the group voted 5 to 1" help="Everyone sees it in the league log, with what changed." />
          <button type="submit" class="btn" disabled={busy || changes.length === 0}>
            Save goals
          </button>
        </>
      )}
      {note && (
        <p class={note.error ? 'field-error' : 'panel-ok'} role="status">
          {note.text}
        </p>
      )}
    </form>
  );
}
