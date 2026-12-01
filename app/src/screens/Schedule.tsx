import { useState } from 'preact/hooks';
import { MODE_BLURBS, MODE_NAMES, addDays, isPairedMode, type GroupMode, type WeekMode } from '@tcl/engine';
import { groupLines, type GroupDoc } from '../group/words.ts';
import { Rolling } from '../ui/parts.tsx';

export interface Result {
  player: string;
  opponent: string;
  points: number;
  opponentPoints: number;
  /** `none` in a Bounty or Alley week, which counts toward nobody's record. */
  outcome: 'win' | 'draw' | 'loss' | 'none';
  seasonPoints: number;
}

export interface WeekDoc {
  week: number;
  /** The group-play mode, or `regular`. */
  mode?: string;
  /** `playoff` for a playoff round, which the Playoffs panel shows. */
  phase?: string;
  pairs?: { a: string; b: string }[];
  teams?: { blue: string[]; orange: string[] };
  /** 2v2's matchups, once drawn on its Monday: a duo (or a trio) against a duo, or `[HOUSE]`. */
  duos?: { a: string[]; b: string[] }[] | null;
  status?: 'provisional' | 'final';
  results?: Record<string, Result>;
  awards?: { mvp: string[]; bust: string[]; wheel: string[] };
  /** A group-play week's summary, once settled. */
  group?: GroupDoc | null;
}

const percent = (chance: number) => `${Math.round(chance * 100)}%`;

/** This week's live points: each player's, and The House's, as Game Day works them out. */
export interface LiveScores {
  totals: Record<string, { points: number; beers: number }>;
  house: { points: number; beers: number } | null;
}
const points = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1));
const modeName = (mode: string | undefined) => (mode && mode in MODE_NAMES ? MODE_NAMES[mode as GroupMode] : null);
const modeBlurb = (mode: string | undefined) => (mode && mode in MODE_BLURBS ? MODE_BLURBS[mode as GroupMode] : null);

/** "Nov 30 – Dec 6", or "Dec 7 – 13" within one month: a regular week, Monday to Sunday. */
export function weekDates(kickoff: string, week: number): string {
  const monday = addDays(kickoff, 7 * (week - 1));
  const sunday = addDays(monday, 6);
  const month = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = (date: string) => Number(date.slice(8));
  return month(monday) === month(sunday) ? `${month(monday)} ${day(monday)} – ${day(sunday)}` : `${month(monday)} ${day(monday)} – ${month(sunday)} ${day(sunday)}`;
}

function Arrow(props: { back?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={props.back ? 'M10 3L5 8l5 5' : 'M6 3l5 5-5 5'} />
    </svg>
  );
}

/**
 * The season's weeks, one at a time (the commish's request, 2026-11-26): it
 * opens on this week's faceoffs, and the arrows go back through the results,
 * with each week's MVP, Bust and Wheel, and on to the weeks to come.
 */
export function Schedule(props: {
  weeks: { id: string; data: WeekDoc }[];
  currentPeriod: string | null;
  kickoff?: string | null;
  me: string;
  name: (player: string) => string;
  /** A 1v1's odds, side a's chance from 0 to 1: shown before the week is settled. */
  odds?: (pair: { a: string; b: string }, week: number) => number;
  /** This week's live points, while it is under way (the commish's request, 2026-12-01). */
  live?: LiveScores | null;
}) {
  const weeks = props.weeks.filter((week) => week.data.phase !== 'playoff').sort((a, b) => a.data.week - b.data.week);
  // This week if it is on the schedule, else the latest week with results, else the first to come.
  const start = (() => {
    const current = weeks.findIndex((week) => week.id === props.currentPeriod);
    if (current >= 0) return current;
    const settled = weeks.map((week) => Boolean(week.data.results)).lastIndexOf(true);
    return settled >= 0 ? settled : 0;
  })();
  const [picked, setPicked] = useState<number | null>(null);
  const at = Math.min(Math.max(picked ?? start, 0), Math.max(weeks.length - 1, 0));
  const week = weeks[at];
  const state = week?.data.results ? (week.data.status === 'final' ? 'Final' : 'Provisional') : week?.id === props.currentPeriod ? 'This week' : at > start ? 'Coming up' : 'Played';

  return (
    <section class="panel league-panel schedule" aria-labelledby="schedule-title">
      <h2 id="schedule-title">Schedule</h2>
      {!week ? (
        <p class="panel-text">The schedule appears after the draft.</p>
      ) : (
        <>
          <div class="schedule-nav">
            <button type="button" class="schedule-arrow" aria-label="Earlier week" disabled={at === 0} onClick={() => setPicked(at - 1)}>
              <Arrow back />
            </button>
            <div class="schedule-title" aria-live="polite">
              <p class="result-head">
                Week {week.data.week}
                {modeName(week.data.mode) && <> · {modeName(week.data.mode)}</>}
              </p>
              <p class="schedule-status">
                <span class="schedule-pill" data-state={state === 'This week' ? 'live' : state === 'Final' ? 'final' : 'other'}>
                  {state}
                </span>{' '}
                · {at + 1} of {weeks.length}
              </p>
            </div>
            <button type="button" class="schedule-arrow" aria-label="Later week" disabled={at === weeks.length - 1} onClick={() => setPicked(at + 1)}>
              <Arrow />
            </button>
          </div>
          <WeekBody
            week={week.data}
            dates={props.kickoff ? weekDates(props.kickoff, week.data.week) : null}
            current={week.id === props.currentPeriod}
            me={props.me}
            name={props.name}
            odds={props.odds}
            live={week.id === props.currentPeriod ? (props.live ?? null) : null}
          />
        </>
      )}
    </section>
  );
}

/**
 * One week, like an official fixtures card: a strip with its dates, then a
 * row a matchup, the names either side of the score once it is settled, or
 * of "vs" before. Its awards follow, once settled.
 */
function WeekBody(props: { week: WeekDoc; dates: string | null; current: boolean; me: string; name: (player: string) => string; odds?: (pair: { a: string; b: string }, week: number) => number; live: LiveScores | null }) {
  const { week, name, me } = props;
  const isPaired = isPairedMode((week.mode ?? 'regular') as WeekMode);
  const strip = (label: string) => (
    <p class="schedule-strip">
      <span>{props.dates ?? `Week ${week.week}`}</span>
      <span>{label}</span>
    </p>
  );
  if (week.results) {
    const seen = new Set<string>();
    return (
      <div class="result-week">
        <div class="schedule-board">
          {strip(week.status === 'final' ? 'Final scores' : 'Scores')}
          <ul class="pairs">
            {groupLines(week.group, name)?.map((line) => (
              <li data-me={line.players.includes(me)}>{line.text}</li>
            ))}
            {Object.values(week.group ? {} : week.results)
              .filter((result) => result.outcome !== 'none')
              .filter((result) => {
                if (seen.has(result.player)) return false;
                seen.add(result.player);
                seen.add(result.opponent);
                return true;
              })
              .map((result) => (
                <li class="fixture" data-me={result.player === me || result.opponent === me}>
                  <span class="fixture-name" data-won={result.outcome === 'win'}>
                    {name(result.player)}
                  </span>{' '}
                  <span class="fixture-score">
                    <strong data-won={result.outcome === 'win'}>{points(result.points)}</strong> <span class="sr-only">{result.outcome === 'draw' ? 'drew' : result.outcome === 'win' ? 'beat' : 'lost to'}</span>
                    <span class="fixture-dash" aria-hidden="true">
                      –
                    </span>{' '}
                    <strong data-won={result.outcome === 'loss'}>{points(result.opponentPoints)}</strong>
                  </span>{' '}
                  <span class="fixture-name fixture-right" data-won={result.outcome === 'loss'}>
                    {name(result.opponent)}
                  </span>
                </li>
              ))}
          </ul>
        </div>
        {week.awards && (week.awards.mvp.length > 0 || week.awards.bust.length > 0 || week.awards.wheel.length > 0) && (
          <p class="result-awards">
            {week.awards.mvp.length > 0 && (
              <span class="schedule-award">
                <b>MVP</b> {week.awards.mvp.map(name).join(', ')}
              </span>
            )}{' '}
            {week.awards.bust.length > 0 && (
              <span class="schedule-award">
                <b>Bust</b> {week.awards.bust.map(name).join(', ')}
              </span>
            )}{' '}
            {week.awards.wheel.length > 0 && (
              <span class="schedule-award">
                <b>Wheel</b> {week.awards.wheel.map(name).join(', ')}
              </span>
            )}
          </p>
        )}
      </div>
    );
  }
  return (
    <div class="result-week">
      {modeBlurb(week.mode) && (
        <p class="result-mode">
          {modeBlurb(week.mode)}
          {props.current && ' Game Day shows how it stands.'}
        </p>
      )}
      <div class="schedule-board">
        {strip(props.live ? 'Live scores' : week.mode === 'teamWeek' ? 'Teams' : 'Matchups')}
        <ul class="pairs">
          {props.live && (week.pairs ?? []).map((pair) => <LiveFixture a={[pair.a]} b={[pair.b]} live={props.live!} me={me} name={name} chance={pair.a !== 'HOUSE' && pair.b !== 'HOUSE' && isPaired ? (props.odds?.(pair, week.week) ?? 0.5) : 0.5} />)}
          {props.live && week.mode === 'teamWeek' && week.teams && <LiveFixture a={week.teams.blue} b={week.teams.orange} live={props.live} me={me} name={name} label={{ a: 'Blue', b: 'Orange' }} />}
          {props.live && week.mode === 'twoVTwo' && (week.duos ?? []).map((match) => <LiveFixture a={match.a} b={match.b} live={props.live!} me={me} name={name} />)}
          {!props.live &&
            (week.pairs ?? []).map((pair) => {
              // The week's odds, once there is something to go on; The House's games have none.
              const chance = pair.a !== 'HOUSE' && pair.b !== 'HOUSE' && isPaired ? (props.odds?.(pair, week.week) ?? 0.5) : 0.5;
              return (
                <li class="fixture" data-me={pair.a === me || pair.b === me}>
                  <span class="fixture-name">{name(pair.a)}</span>{' '}
                  <span class="fixture-mid">
                    {chance !== 0.5 && (
                      <span class="fixture-odds" data-fav={chance > 0.5}>
                        {percent(chance)}
                      </span>
                    )}{' '}
                    <span class="fixture-vs">vs</span>{' '}
                    {chance !== 0.5 && (
                      <span class="fixture-odds" data-fav={chance < 0.5}>
                        {percent(1 - chance)}
                      </span>
                    )}
                  </span>{' '}
                  <span class="fixture-name fixture-right">{name(pair.b)}</span>
                </li>
              );
            })}
          {week.mode === 'teamWeek' &&
            week.teams &&
            (['blue', 'orange'] as const).map((team) => (
              <li data-me={week.teams![team].includes(me)} data-team={team}>
                {team === 'blue' ? 'Blue' : 'Orange'}: {week.teams![team].map(name).join(', ')}
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * One match this week, live: each side's points as they stand, or for a
 * squad or a duo its average per player, the leader marked. The House
 * scores the league's average, as on Game Day.
 */
function LiveFixture(props: { a: string[]; b: string[]; live: LiveScores; me: string; name: (player: string) => string; label?: { a: string; b: string }; chance?: number }) {
  const sideOf = (players: string[]) => {
    if (players.includes('HOUSE')) return props.live.house?.points ?? 0;
    const each = players.map((player) => props.live.totals[player]?.points ?? 0);
    return each.length ? each.reduce((sum, value) => sum + value, 0) / each.length : 0;
  };
  const nameOf = (players: string[], label?: string) => label ?? players.map((player) => (player === 'HOUSE' ? 'The House' : props.name(player))).join(' & ');
  const a = sideOf(props.a);
  const b = sideOf(props.b);
  const show = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1)).replace('-', '−');
  return (
    <li class="fixture fixture-live" data-me={props.a.includes(props.me) || props.b.includes(props.me)}>
      <span class="fixture-name" data-won={a > b}>
        {nameOf(props.a, props.label?.a)}
      </span>{' '}
      <span class="fixture-mid">
        {/* The week's odds stay beside the live score (ruling R26). */}
        {props.chance !== undefined && props.chance !== 0.5 && (
          <span class="fixture-odds" data-fav={props.chance > 0.5}>
            {percent(props.chance)}
          </span>
        )}{' '}
        <span class="fixture-score">
          <strong data-won={a > b}>
            <Rolling value={a} text={show(a)} />
          </strong>
          <span class="fixture-dash" aria-hidden="true">
            –
          </span>{' '}
          <strong data-won={b > a}>
            <Rolling value={b} text={show(b)} />
          </strong>
        </span>{' '}
        {props.chance !== undefined && props.chance !== 0.5 && (
          <span class="fixture-odds" data-fav={props.chance < 0.5}>
            {percent(1 - props.chance)}
          </span>
        )}
      </span>{' '}
      <span class="fixture-name fixture-right" data-won={b > a}>
        {nameOf(props.b, props.label?.b)}
      </span>
    </li>
  );
}
