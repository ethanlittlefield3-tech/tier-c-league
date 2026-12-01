import { useState } from 'preact/hooks';
import { CarArt } from '../art/car/CarArt.tsx';
import type { CarParts } from '../art/car/draw.ts';
import { SmallNunchucks } from '../art/SmallNunchucks.tsx';
import type { Me, Trouble } from '../data/identity.ts';
import { useDoc } from '../data/hooks.ts';
import { loadData } from '../data/load.ts';
import { whyOf } from '../data/why.ts';
import { NAME_MAX, nameProblem, tidyName } from '../join/name.ts';
import { Back, Field, Heading } from '../ui/parts.tsx';
import { RANK_NAMES, activeStickers, formScore, type Rank, type StickerId } from '@tcl/engine';
import { Alerts } from './Alerts.tsx';
import './profile.css';
import './ideas.css';

const TROUBLE: Record<Trouble, string> = {
  'not-open': 'The league is not open yet.',
  offline: 'No answer from the league. Check your signal and try again.',
  refused: 'The league said no. This phone may have been signed out: close the app and open it again.',
};

/**
 * Your Profile (SCOPE.md, "Screens"): your name, your recovery key, your
 * rank and badges, alerts, signing this phone out and the league log. Stats
 * and "Suggest an idea" arrive with the features they belong to.
 */
/** What a sticker on your car says about you. */
const STICKER_WHY: Record<StickerId, string> = {
  dodger: 'Your car wears the Dare Dodger sticker for a week: a dare went unproven.',
  L: 'Your car wears an L for a week: you lost a rematch.',
};

export function Profile(props: { me: Me; onBack: () => void; onRenamed: (me: Me) => void; onSignedOut: () => void; onCommish: () => void; onLog: () => void; onIdeas?: () => void; onRules?: () => void }) {
  const league = useDoc<{ commish?: string; coCommish?: string | null }>(`leagues/${props.me.league}`);
  const isCommish = league.data !== null && (league.data.commish === props.me.player || league.data.coCommish === props.me.player);
  const mine = useDoc<{ car?: Partial<CarParts>; stickers?: Partial<Record<string, { until?: unknown }>>; rank?: Rank; rankHistory?: { points: number; max: number }[] }>(`leagues/${props.me.league}/players/${props.me.player}`);
  const form = formScore(mine.data?.rankHistory ?? []);
  const [name, setName] = useState(props.me.displayName);
  const [nameNote, setNameNote] = useState<{ error: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const [key, setKey] = useState<string | null>(null);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [fetchingKey, setFetchingKey] = useState(false);
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');

  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  const saveName = async (event: Event) => {
    event.preventDefault();
    if (saving) return;
    const problem = nameProblem(name);
    if (problem === 'empty') return setNameNote({ error: true, text: 'Type a name first.' });
    if (problem === 'too-long') return setNameNote({ error: true, text: `That is too long. A name can be up to ${NAME_MAX} characters.` });
    const tidy = tidyName(name);
    if (tidy === props.me.displayName) {
      setName(tidy);
      return setNameNote({ error: false, text: 'That is already your name.' });
    }
    setSaving(true);
    setNameNote(null);
    try {
      const data = await loadData();
      const renamed = await data.rename(props.me, tidy);
      setName(tidy);
      setNameNote({ error: false, text: 'Saved.' });
      props.onRenamed(renamed);
    } catch (failure) {
      setNameNote({ error: true, text: TROUBLE[whyOf(failure)] });
    } finally {
      setSaving(false);
    }
  };

  const toggleKey = async () => {
    if (key !== null) return setKey(null);
    if (fetchingKey) return;
    setFetchingKey(true);
    setKeyError(null);
    try {
      const data = await loadData();
      setKey(await data.myKey(props.me));
      setCopied('no');
    } catch (failure) {
      setKeyError(TROUBLE[whyOf(failure)]);
    } finally {
      setFetchingKey(false);
    }
  };

  const copyKey = async () => {
    if (!key) return;
    try {
      await navigator.clipboard.writeText(key);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  };

  const signOut = async () => {
    if (leaving) return;
    setLeaving(true);
    setLeaveError(null);
    try {
      const data = await loadData();
      await data.signOut(props.me);
      props.onSignedOut();
    } catch (failure) {
      setLeaveError(TROUBLE[whyOf(failure)]);
      setLeaving(false);
    }
  };

  return (
    <main class="screen profile">
      <div class="screen-body">
        <Back onBack={props.onBack} />
        {/* You, in the Telemetry look (the commish's request, 2026-12-01): your car, name and rank on one card. */}
        <section class="pf-hero" aria-label="You">
          <CarArt parts={mine.data?.car} stickers={mine.data?.stickers} class="profile-car" />
          <div class="pf-hero-text">
            <Heading>{props.me.displayName}</Heading>
            <p class="profile-league">{props.me.leagueName}</p>
            <p class="pf-chips">
              {mine.data?.rank && (
                <span class="pf-chip" data-rank={mine.data.rank}>
                  {RANK_NAMES[mine.data.rank]}
                </span>
              )}
              {form !== null && <span class="pf-chip">Form {form}</span>}
              {isCommish && <span class="pf-chip pf-chip-gold">Commish</span>}
            </p>
          </div>
          {activeStickers(mine.data?.stickers, Date.now()).map((id) => (
            <p key={id} class="profile-sticker">
              {STICKER_WHY[id]}
            </p>
          ))}
        </section>

        {/* Right below your car: everything you open from here, as small tiles. */}
        <nav class="pf-tiles" aria-label="Open">
          {isCommish && (
            <button type="button" class="pf-tile pf-tile-gold" onClick={props.onCommish}>
              <TileIcon kind="commish" />
              Commish tools
            </button>
          )}
          <button type="button" class="pf-tile" onClick={props.onRules}>
            <TileIcon kind="rules" />
            Rulebook
          </button>
          <button type="button" class="pf-tile" onClick={props.onIdeas}>
            <TileIcon kind="ideas" />
            Suggest an idea
          </button>
          <button type="button" class="pf-tile" aria-label="Open the league log" onClick={props.onLog}>
            <TileIcon kind="log" />
            League log
          </button>
        </nav>

        <p class="pf-label">Account</p>
        <div class="settings-group">
          <form class="panel settings-row" onSubmit={saveName} noValidate>
            <h2>Display name</h2>
            <div class="profile-name-row">
              <Field
                id="profile-name"
                label="Display name"
                value={name}
                onInput={(value) => {
                  setName(value);
                  setNameNote(null);
                }}
                maxLength={40}
                hideLabel
                error={nameNote?.error ? nameNote.text : null}
                help={`Up to ${NAME_MAX} characters.`}
              />
              <button class="btn settings-btn" type="submit" disabled={saving}>
                {saving ? 'Saving' : 'Save name'}
              </button>
            </div>
            {nameNote && !nameNote.error && (
              <p class="panel-ok" role="status">
                {nameNote.text}
              </p>
            )}
          </form>

          <section class="panel settings-row" aria-labelledby="profile-key-title">
            <div class="settings-line">
              <div>
                <h2 id="profile-key-title">Recovery key</h2>
                <p class="panel-text">The only way back in on a new phone. Your commish can look it up too.</p>
              </div>
              <button class={key === null ? 'btn settings-btn' : 'btn-quiet'} type="button" onClick={toggleKey} disabled={fetchingKey} aria-expanded={key !== null}>
                {key !== null ? 'Hide my key' : fetchingKey ? 'Getting it' : 'Show my key'}
              </button>
            </div>
            {key !== null && (
              <>
                <p class="profile-key" aria-label={`Your recovery key is ${key.split('').join(' ')}`}>
                  {key}
                </p>
                <button class="btn btn-second" type="button" onClick={copyKey}>
                  {copied === 'yes' ? 'Copied' : 'Copy the key'}
                </button>
                {copied === 'failed' && (
                  <p class="panel-text" role="status">
                    That did not work here. Write the key down or take a screenshot.
                  </p>
                )}
              </>
            )}
            {keyError && (
              <p class="field-error" role="alert">
                {keyError}
              </p>
            )}
          </section>
        </div>

        <p class="pf-label">Settings</p>
        <Alerts me={props.me} />

        <div class="settings-group pf-phone">
          <section class="panel settings-row" aria-labelledby="profile-phone-title">
            {confirming ? (
              <>
                <h2 id="profile-phone-title">This phone</h2>
                <p class="panel-text">
                  <strong>Sign out of this phone?</strong> Your profile stays as it is. You need your recovery key to get back in.
                </p>
                {leaveError && (
                  <p class="field-error" role="alert">
                    {leaveError}
                  </p>
                )}
                <button class="btn btn-danger" type="button" onClick={signOut} disabled={leaving}>
                  {leaving ? 'Signing out' : 'Sign out'}
                </button>
                <button class="btn-quiet" type="button" onClick={() => setConfirming(false)} disabled={leaving}>
                  Cancel
                </button>
              </>
            ) : (
              <div class="settings-line">
                <div>
                  <h2 id="profile-phone-title">This phone</h2>
                  <p class="panel-text">For a phone you are giving away or no longer use.</p>
                </div>
                <button class="btn btn-second settings-btn" type="button" onClick={() => setConfirming(true)}>
                  Sign out of this phone
                </button>
              </div>
            )}
          </section>
        </div>

        <p class="profile-credit">
          <SmallNunchucks />A Nunchucks Production
        </p>
      </div>
    </main>
  );
}

/** The tiles' small icons, drawn here: a wrench, an open book, a light bulb and a list. */
function TileIcon(props: { kind: 'commish' | 'rules' | 'ideas' | 'log' }) {
  const paths: Record<typeof props.kind, string> = {
    commish: 'M14.5 3.5a4 4 0 0 0-5.3 5.3L3.5 14.5l2 2 5.7-5.7a4 4 0 0 0 5.3-5.3l-2.4 2.4-2-2z',
    rules: 'M3 4.5c2.6-1 5-1 7 .8 2-1.8 4.4-1.8 7-.8v11c-2.6-1-5-1-7 .8-2-1.8-4.4-1.8-7-.8zM10 5.3v11',
    ideas: 'M10 2.5a5.5 5.5 0 0 0-3.2 10v2h6.4v-2A5.5 5.5 0 0 0 10 2.5zM7.8 17.5h4.4',
    log: 'M6.5 5h10M6.5 10h10M6.5 15h10M3.2 5h.6M3.2 10h.6M3.2 15h.6',
  };
  return (
    <svg class="pf-tile-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={paths[props.kind]} />
    </svg>
  );
}
