import { useEffect, useState } from 'preact/hooks';
import { WEEKLY_GOAL_LENGTH, WEEKLY_GOAL_POINTS, receiptDue, weeklyWindows, type CalendarTimes } from '@tcl/engine';
import { useDoc } from '../data/hooks.ts';
import type { Me, Trouble } from '../data/identity.ts';
import { loadData } from '../data/load.ts';
import { whyOf } from '../data/why.ts';
import { recall, remember } from '../storage.ts';
import { timeLeft } from '../ui/when.ts';
import type { WeeklyGoalDoc } from './useMatchup.ts';
import './weekly.css';

const TROUBLE: Record<Trouble, string> = {
  'not-open': 'The league is not open yet.',
  offline: 'No answer from the league. Check your signal and try again.',
  refused: 'That was not accepted: the window may have closed.',
};

/** A week's calendar day, as Game Day has it. */
type WeekDay = CalendarTimes & { sixPm?: number; end?: number; nextEnd?: number };

const introKey = (me: Me) => `tcl.weekly.intro.${me.league}.${me.player}`;

/**
 * Your weekly goal (the commish's ruling R64, 2026-12-02), under Beers on
 * Game Day: written from Monday until Monday locks at noon on Tuesday, ticked
 * done any time until Sunday locks at noon on Monday, +2 to the week. The
 * first time Monday's window is open for you, a pop-up asks for it once;
 * after that it's just this row.
 */
export function WeeklyGoalRow(props: { me: Me; seasonId: string; week: readonly WeekDay[]; goal: WeeklyGoalDoc | null; loading: boolean; now: number; /** False in a practice week: its pop-up waits for the real season. */ intro?: boolean }) {
  const windows = weeklyWindows(props.week);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [intro, setIntro] = useState(false);
  const goal = props.goal;
  const setOpen = windows !== null && props.now >= windows.set.start && props.now < windows.set.lock;
  const tickOpen = windows !== null && props.now >= windows.tick.start && props.now < windows.tick.lock;

  // The one-time pop-up: the first time this phone sees Monday's window open with no goal set.
  useEffect(() => {
    if (props.loading || goal || !setOpen || props.intro === false) return;
    if (recall(introKey(props.me))) return;
    remember(introKey(props.me), '1');
    setIntro(true);
  }, [props.loading, goal === null, setOpen]);

  if (!windows || props.loading) return null;
  const period = props.week[0]!.period;

  const save = (words: string) => {
    if (busy || words.trim().length === 0) return;
    setBusy(true);
    setError(null);
    void loadData()
      .then((api) => api.saveWeekly(props.me, props.seasonId, { period, monday: windows.monday, sunday: windows.sunday, text: words, isNew: !goal }))
      .then(() => {
        setEditing(false);
        setIntro(false);
      })
      .catch((failure: unknown) => setError(TROUBLE[whyOf(failure)]))
      .finally(() => setBusy(false));
  };
  const tick = () => {
    if (busy || !goal || !tickOpen) return;
    setBusy(true);
    setError(null);
    void loadData()
      .then((api) => api.tickWeekly(props.me, props.seasonId, period, !goal.done))
      .catch((failure: unknown) => setError(TROUBLE[whyOf(failure)]))
      .finally(() => setBusy(false));
  };

  const form = (
    <form
      class="weekly-form"
      onSubmit={(event) => {
        event.preventDefault();
        save(text);
      }}
    >
      <input type="text" class="weekly-input" aria-label="Your weekly goal" placeholder="One goal for this week" maxLength={WEEKLY_GOAL_LENGTH} value={text} onInput={(event) => setText((event.currentTarget as HTMLInputElement).value)} />
      <button type="submit" class="weekly-save" disabled={busy || text.trim().length === 0}>
        {goal ? 'Save' : 'Set goal'}
      </button>
    </form>
  );

  return (
    <>
      <section class="check-row check-weekly" aria-label="Weekly goal" data-done={goal?.done === true || undefined}>
        {goal && !editing ? (
          <button type="button" class="weekly-mark" aria-pressed={goal.done} aria-label={`Weekly goal: ${goal.text}`} disabled={!tickOpen || busy} onClick={tick}>
            <span class="check-mark" aria-hidden="true" />
          </button>
        ) : (
          <span class="weekly-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="8.5" />
              <circle cx="12" cy="12" r="4.5" />
              <circle cx="12" cy="12" r="1.2" />
            </svg>
          </span>
        )}
        <div class="weekly-body">
          <span class="weekly-label">
            Weekly goal <span class="weekly-points">+{WEEKLY_GOAL_POINTS}</span>
          </span>
          {goal && !editing ? <p class="weekly-text">{goal.text}</p> : setOpen ? form : <p class="weekly-note">{goal ? '' : 'No weekly goal this week. The next one opens Monday: write it by 12:00 pm Tuesday.'}</p>}
          {goal && !editing && (
            <p class="weekly-note">
              {goal.done
                ? tickOpen
                  ? `Done: +${WEEKLY_GOAL_POINTS} this week. Untick it if it isn't.`
                  : `Done: +${WEEKLY_GOAL_POINTS}.`
                : tickOpen
                  ? `Tick it when it's done, by 12:00 pm next Monday (${timeLeft(windows.tick.lock - props.now)} left).`
                  : 'Not done this week.'}
              {setOpen && (
                <>
                  {' '}
                  <button
                    type="button"
                    class="weekly-edit"
                    onClick={() => {
                      setText(goal.text);
                      setEditing(true);
                    }}
                  >
                    Edit
                  </button>
                </>
              )}
            </p>
          )}
          {error && (
            <p class="field-error" role="alert">
              {error}
            </p>
          )}
        </div>
      </section>

      {intro && (
        <div class="weekly-intro" role="dialog" aria-modal="true" aria-labelledby="weekly-intro-title">
          <div class="weekly-intro-sheet">
            <p class="weekly-intro-kick">New this week</p>
            <h2 id="weekly-intro-title">Your weekly goal</h2>
            <p>
              One goal of your own for the week. Done by Sunday, it's <strong>+{WEEKLY_GOAL_POINTS}</strong> on your week. Write it by 12:00 pm Tuesday; tick it on Game Day, under Beers, by 12:00 pm next Monday. Your opponent can ask for receipts.
            </p>
            {form}
            <button type="button" class="btn-quiet" onClick={() => setIntro(false)}>
              Later
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Your opponent's weekly goal, on their day (ruling R64): what it is, whether
 * they ticked it, and receipts on it once ticked, until Sunday locks. It
 * takes one of your 3 requests for the week, like any receipt.
 */
export function TheirWeekly(props: { me: Me; seasonId: string; them: { id: string; name: string }; goal: WeeklyGoalDoc | null; asked: boolean; slotsUsed: number[]; now: number }) {
  const sunday = useDoc<WeekDay & { sixPm: number; end: number; nextEnd: number }>(props.goal ? `leagues/${props.me.league}/seasons/${props.seasonId}/calendar/${props.goal.sunday}` : null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ error: boolean; text: string } | null>(null);
  if (!props.goal) return <p class="match-weekly match-weekly-none">No weekly goal this week.</p>;
  const goal = props.goal;
  const free = [1, 2, 3].find((n) => !props.slotsUsed.includes(n)) ?? null;
  const canAsk = goal.done && !props.asked && free !== null && sunday.data !== null && props.now < sunday.data.lock;

  const ask = () => {
    if (!canAsk || busy || !sunday.data) return;
    setBusy(true);
    setNote(null);
    const deadline = receiptDue(sunday.data, Date.now());
    void loadData()
      .then((api) => api.askForReceipts(props.me, props.seasonId, { target: props.them.id, date: goal.sunday, square: 'weekly', period: goal.period, slot: free!, deadline }))
      .then(() => setNote({ error: false, text: `Asked. ${props.them.name} has ${timeLeft(deadline - Date.now())} to prove it.` }))
      .catch((failure: unknown) => setNote({ error: true, text: TROUBLE[whyOf(failure)] }))
      .finally(() => setBusy(false));
  };

  return (
    <div class="match-weekly" data-done={goal.done || undefined}>
      <span class="match-weekly-label">
        Weekly goal <span class="weekly-points">+{WEEKLY_GOAL_POINTS}</span>
      </span>
      <p class="match-weekly-text">
        {goal.text} <span class="match-weekly-state">{goal.done ? '· Done' : '· Not yet'}</span>
      </p>
      {goal.done &&
        (props.asked ? (
          <p class="weekly-note">Receipts asked.</p>
        ) : canAsk ? (
          <button type="button" class="weekly-edit" disabled={busy} onClick={ask}>
            Ask for receipts
          </button>
        ) : null)}
      {note && (
        <p class={note.error ? 'field-error' : 'weekly-note'} role={note.error ? 'alert' : 'status'}>
          {note.text}
        </p>
      )}
    </div>
  );
}
