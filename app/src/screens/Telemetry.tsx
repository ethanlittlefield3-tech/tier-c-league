import { RANK_NAMES, type Lane, type Rank } from '@tcl/engine';
import { Loading, Rolling } from '../ui/parts.tsx';
import { FormGauge } from '../art/FormGauge.tsx';
import { useAll, useDoc, useNow, useWhere } from '../data/hooks.ts';
import type { Me } from '../data/identity.ts';
import { seasonDates, type DayEntry } from '../today/model.ts';
import { telemetryModel, WINDOW_DAYS, type RadarShape, type TelemetryModel } from '../telemetry/model.ts';
import { SeasonWrapped } from './SeasonWrapped.tsx';
import './telemetry.css';

const LANE_NAMES: Record<Lane, string> = { mind: 'Mind', body: 'Body', wildcard: 'Wildcard' };
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const one = (value: number) => (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, '');
const signed = (value: number) => (value > 0 ? `+${one(value)}` : value < 0 ? `−${one(-value)}` : '0');
const percent = (value: number) => `${Math.round(value * 100)}%`;
const hours = (minutes: number) => {
  const whole = Math.floor(minutes / 60);
  const rest = Math.round(minutes - whole * 60);
  return whole === 0 ? `${rest}m` : rest === 0 ? `${whole}h` : `${whole}h ${rest}m`;
};
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** What to work on, from the biggest leak, in plain words. */
function leakTip(model: TelemetryModel): string | null {
  const leak = model.leak;
  if (!leak) return null;
  if (leak.kind === 'goals') return `Missed goals cost you ${one(leak.perWeek)} a week. Your ${LANE_NAMES[leak.lane!]} goal is the one you miss most: two more a week is +2.`;
  if (leak.kind === 'screen') return `Screen time costs you ${one(leak.perWeek)} a week against its best. Every hour less a day is worth up to +7 a week.`;
  if (leak.kind === 'beers') return `Beers cost you ${one(leak.perWeek)} a week, one point each.`;
  return `Days with nothing logged cost you ${one(leak.perWeek)} a week. Logging something every day, even a bad one, stops it.`;
}

const LEAKS: { key: keyof TelemetryModel['leaks']; name: string }[] = [
  { key: 'goals', name: 'Missed goals' },
  { key: 'screen', name: 'Screen time' },
  { key: 'beers', name: 'Beers' },
  { key: 'noShows', name: 'Nothing logged' },
];

const ROWS: Record<string, { name: string; show: (value: number) => string }> = {
  points: { name: 'Points a week', show: one },
  goals: { name: 'Goals hit', show: percent },
  screen: { name: 'Screen time a day', show: hours },
  beers: { name: 'Beers a week', show: one },
  logged: { name: 'Days logged', show: percent },
};

/** A small ring for a lane's hit rate. */
function LaneRing(props: { rate: number | null }) {
  const length = 2 * Math.PI * 16;
  const filled = (props.rate ?? 0) * length;
  return (
    <svg class="tm-ring" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="16" class="tm-ring-track" />
      <circle cx="20" cy="20" r="16" class="tm-ring-fill" stroke-dasharray={`${filled.toFixed(2)} ${length.toFixed(2)}`} transform="rotate(-90 20 20)" />
    </svg>
  );
}

const CORNERS: { key: keyof RadarShape; name: string }[] = [
  { key: 'mind', name: 'Mind' },
  { key: 'body', name: 'Body' },
  { key: 'wildcard', name: 'Wildcard' },
  { key: 'screen', name: 'Screen' },
  { key: 'beers', name: 'Beers' },
];
const RADAR = { x: 130, y: 116, r: 74 };

/** A corner's point on the radar, `value` of the way out from the middle. */
function corner(index: number, value: number): [number, number] {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / CORNERS.length;
  return [RADAR.x + Math.cos(angle) * RADAR.r * value, RADAR.y + Math.sin(angle) * RADAR.r * value];
}
const outline = (values: readonly number[]) =>
  values
    .map((value, index) =>
      corner(index, value)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ');

/** The lane radar: this window's shape, with the window before's faint behind it. */
function Radar(props: { now: RadarShape; before: RadarShape | null }) {
  const now = CORNERS.map((each) => props.now[each.key]);
  return (
    <svg class="tm-radar" viewBox="0 0 260 214" aria-hidden="true">
      {[0.25, 0.5, 0.75, 1].map((ring) => (
        <polygon class="tm-radar-ring" points={outline(CORNERS.map(() => ring))} />
      ))}
      {CORNERS.map((_, index) => {
        const [x, y] = corner(index, 1);
        return <line class="tm-radar-spoke" x1={RADAR.x} y1={RADAR.y} x2={x.toFixed(1)} y2={y.toFixed(1)} />;
      })}
      {props.before && <polygon class="tm-radar-before" points={outline(CORNERS.map((each) => props.before![each.key]))} />}
      <g class="tm-radar-now">
        <polygon points={outline(now)} />
        {now.map((value, index) => {
          const [x, y] = corner(index, value);
          return <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r="2.6" />;
        })}
      </g>
      {CORNERS.map((each, index) => {
        const [x, y] = corner(index, 1.16);
        const top = index === 0;
        return (
          <text class="tm-radar-name" x={x.toFixed(1)} y={(top ? y - 12 : y + 2).toFixed(1)} text-anchor={top ? 'middle' : x > RADAR.x ? 'start' : 'end'}>
            {each.name}
            <tspan class="tm-radar-value" x={x.toFixed(1)} dy="13">
              {percent(props.now[each.key])}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}

function Card(props: { title: string; meta?: string; children: preact.ComponentChildren; label: string }) {
  return (
    <section class="tm-card" aria-label={props.label}>
      <header class="tm-card-head">
        <h2>{props.title}</h2>
        {props.meta && <span>{props.meta}</span>}
      </header>
      {props.children}
    </section>
  );
}

/**
 * Telemetry (the commish's request, 2026-11-28): your own numbers. Your form
 * is the spotlight, one number on a boost gauge; then where your points go,
 * your lanes, screen time, the shape of your week, how steady you are, and
 * how you stand against the league. All from the real season: a practice
 * week never counts here. Once the season is over, its Wrapped card leads.
 */
export function Telemetry(props: { me: Me }) {
  const now = useNow(60_000);
  const leaguePath = `leagues/${props.me.league}`;
  const league = useDoc<{ season?: string | null }>(leaguePath);
  const seasonId = league.data?.season ?? null;
  const seasonPath = seasonId ? `${leaguePath}/seasons/${seasonId}` : null;
  const season = useDoc<{ par: number; kickoff: string; regularWeeks: number; timeZone: string; status?: string; name?: string; champion?: string | null }>(seasonPath);
  const profile = useDoc<{ rankHistory?: { points: number; max: number }[] }>(`${leaguePath}/players/${props.me.player}`);
  const days = useWhere<DayEntry & { date: string }>(seasonPath ? `${seasonPath}/days` : null, 'player', props.me.player);
  const kit = useWhere<{ item?: string; period?: string; date?: string }>(seasonPath ? `${seasonPath}/kit` : null, 'player', props.me.player);
  const weeks = useAll<{ stats?: Record<string, never>; lines?: { player: string; points: number }[] }>(seasonPath ? `${seasonPath}/weeks` : null);
  const players = useAll<{ rankHistory?: { points: number; max: number }[] }>(`${leaguePath}/players`);

  if (league.loading || season.loading || profile.loading) {
    return <Loading label="Reading your telemetry" />;
  }

  const today = season.data ? seasonDates(now, season.data).today : '';
  const model = telemetryModel({
    me: props.me.player,
    season: season.data ? { par: season.data.par, kickoff: season.data.kickoff, regularWeeks: season.data.regularWeeks } : null,
    today,
    logs: Object.fromEntries(days.docs.map((found) => [found.data.date, found.data])),
    kit: kit.docs.map((found) => found.data),
    history: profile.data?.rankHistory ?? [],
    weeks: weeks.docs.map((found) => ({ id: found.id, stats: found.data.stats, lines: found.data.lines })),
    players: players.docs.map((found) => ({ id: found.id, history: found.data.rankHistory ?? [] })),
  });

  const shown = model.form ?? model.pace;
  const moved = model.form !== null && model.formBefore !== null ? model.form - model.formBefore : null;
  const worstLeak = Math.max(...LEAKS.map((leak) => model.leaks[leak.key]), 0.001);
  const shape = model.shape.filter((day) => day.average !== null);
  const bestDay = shape.length ? shape.reduce((a, b) => (a.average! >= b.average! ? a : b)) : null;
  const worstDay = shape.length ? shape.reduce((a, b) => (a.average! <= b.average! ? a : b)) : null;
  const screenMax = Math.max(60, ...model.screen.weeks.map((week) => week.perDay ?? 0), (season.data?.par ?? 3) * 60);

  return (
    <div class="telemetry">
      {seasonId && season.data?.status === 'finished' && <SeasonWrapped me={props.me} seasonId={seasonId} season={season.data} />}
      <section class="tm-hero" aria-label="Your form">
        <div class="tm-gauge">
          <FormGauge value={shown} pace={model.form !== null ? model.pace : null} />
          <div class="tm-readout">
            <span class="tm-readout-label">{model.form !== null ? 'Form' : model.pace !== null ? 'Pace' : 'Form'}</span>
            <strong class="tm-number">{shown === null ? '–' : <Rolling value={shown} text={String(shown)} />}</strong>
            {model.rank && (
              <span class="tm-rank" data-rank={model.rank}>
                {RANK_NAMES[model.rank as Rank]}
              </span>
            )}
          </div>
        </div>
        <p class="tm-hero-note">
          {model.form !== null
            ? moved === null || moved === 0
              ? 'Out of 100: your last 4 final weeks against the most each could score. It moves every Tuesday.'
              : `${moved > 0 ? '▲' : '▼'} ${Math.abs(moved)} since last week. Out of 100: your last 4 final weeks against the most each could score.`
            : model.started
              ? "This week's pace so far, out of 100. Your form fills in once your first week is final."
              : 'Your telemetry starts on kickoff day. Your form fills in once your first week is final.'}
        </p>
        {model.form !== null && model.pace !== null && (
          <p class="tm-pace">
            <span class="tm-pace-mark" aria-hidden="true" />
            This week's pace: <strong>{model.pace}</strong>
          </p>
        )}
      </section>

      {model.started && (
        <>
          <Card title="Where your points go" meta={`Last ${Math.min(WINDOW_DAYS, model.stats.days)} days, a week`} label="Where your points go">
            <ul class="tm-bars">
              {LEAKS.map((leak) => (
                <li data-worst={model.leak?.kind === leak.key}>
                  <span class="tm-bar-name">{leak.name}</span>
                  <span class="tm-bar" aria-hidden="true">
                    <span style={{ transform: `scaleX(${(model.leaks[leak.key] / worstLeak).toFixed(3)})` }} />
                  </span>
                  <strong class="tm-bar-value">{model.leaks[leak.key] > 0 ? `−${one(model.leaks[leak.key])}` : '0'}</strong>
                </li>
              ))}
            </ul>
            <p class="tm-tip">{leakTip(model) ?? 'Nothing given away. A perfect stretch.'}</p>
          </Card>

          <Card title="Goals by lane" meta="Hit rate" label="Goals by lane">
            <ul class="tm-lanes">
              {model.lanes.map((lane) => {
                const change = lane.rate !== null && lane.before !== null ? Math.round((lane.rate - lane.before) * 100) : null;
                return (
                  <li>
                    <span class="tm-lane-ring">
                      <LaneRing rate={lane.rate} />
                      <strong>{lane.rate === null ? '–' : percent(lane.rate)}</strong>
                    </span>
                    <span class="tm-lane-name">{LANE_NAMES[lane.lane]}</span>
                    {change !== null && change !== 0 && (
                      <span class="tm-change" data-up={change > 0}>
                        {change > 0 ? '▲' : '▼'} {Math.abs(change)}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>

          {model.radar && (
            <Card title="Your shape" meta="Out to the edge is all of it" label="Your shape">
              <Radar now={model.radar.now} before={model.radar.before} />
              <p class="tm-legend tm-radar-key" aria-hidden="true">
                <span class="tm-you-key" /> Last {Math.min(WINDOW_DAYS, model.stats.days)} days
                {model.radar.before && (
                  <>
                    <span class="tm-before-key" /> The {WINDOW_DAYS} before
                  </>
                )}
              </p>
              <p class="sr-only">{CORNERS.map((each) => `${each.name}: ${percent(model.radar!.now[each.key])}${model.radar!.before ? `, was ${percent(model.radar!.before[each.key])}` : ''}`).join('. ')}</p>
            </Card>
          )}

          <Card title="Screen time" meta={model.screen.perDay === null ? 'Not logged yet' : `${hours(model.screen.perDay)} a day`} label="Screen time">
            <div class="tm-screen" aria-hidden="true">
              <span class="tm-par" style={{ transform: `translateY(${(-((season.data?.par ?? 3) * 60) / screenMax) * 72}px)` }}>
                <span>Par {season.data?.par ?? 3}h</span>
              </span>
              {model.screen.weeks.map((week) => (
                <span class="tm-screen-week">
                  <span class="tm-screen-bar" data-over={week.perDay !== null && week.perDay > (season.data?.par ?? 3) * 60} style={{ transform: `scaleY(${((week.perDay ?? 0) / screenMax).toFixed(3)})` }} />
                  <small>W{week.week}</small>
                </span>
              ))}
            </div>
            <p class="sr-only">{model.screen.weeks.map((week) => `Week ${week.week}: ${week.perDay === null ? 'not logged' : `${hours(week.perDay)} a day`}`).join('. ')}</p>
          </Card>

          <Card title="Your week" meta="Average day" label="Your week">
            <ol class="tm-shape">
              {model.shape.map((day) => (
                <li data-sign={day.average === null ? 'none' : day.average > 0 ? 'up' : day.average < 0 ? 'down' : 'zero'} aria-label={`${DAYS[day.dayIndex]}: ${day.average === null ? 'no days yet' : signed(day.average)}`}>
                  <small aria-hidden="true">{LETTERS[day.dayIndex]}</small>
                  <strong aria-hidden="true">{day.average === null ? '' : signed(day.average)}</strong>
                </li>
              ))}
            </ol>
            {bestDay && worstDay && bestDay.dayIndex !== worstDay.dayIndex && (
              <p class="tm-tip">
                Best: {DAYS[bestDay.dayIndex]}s, {signed(bestDay.average!)}. Toughest: {DAYS[worstDay.dayIndex]}s, {signed(worstDay.average!)}.
              </p>
            )}
          </Card>

          <Card title="Consistency" label="Consistency">
            <div class="tm-tiles">
              <p>
                <strong>{model.stats.days ? percent(model.stats.logged / model.stats.days) : '–'}</strong>
                <small>Days logged</small>
              </p>
              <p>
                <strong>{model.stats.perfect}</strong>
                <small>Perfect days</small>
              </p>
              <p>
                <strong>{model.streak.current}</strong>
                <small>Day streak · best {model.streak.best}</small>
              </p>
            </div>
          </Card>
        </>
      )}

      <Card title="You vs the league" meta="Settled weeks" label="You against the league">
        {model.league.form === null && model.league.rows.length === 0 ? (
          <p class="tm-tip">The league comes in once the first week is settled.</p>
        ) : (
          <ul class="tm-compare">
            {model.form !== null && model.league.form !== null && (
              <li>
                <span class="tm-compare-name">Form</span>
                <span class="tm-compare-bars" aria-hidden="true">
                  <span class="tm-you" style={{ transform: `scaleX(${(model.form / 100).toFixed(3)})` }} />
                  <span class="tm-them" style={{ transform: `scaleX(${(model.league.form / 100).toFixed(3)})` }} />
                </span>
                <span class="tm-compare-values">
                  <strong>{model.form}</strong> vs {model.league.form}
                </span>
                {model.league.formPlace !== null && (
                  <span class="tm-place">
                    {ordinal(model.league.formPlace)} of {model.league.formOf}
                  </span>
                )}
              </li>
            )}
            {model.league.rows.map((row) => {
              const top = Math.max(row.you, row.league, 0.001);
              return (
                <li>
                  <span class="tm-compare-name">{ROWS[row.key]!.name}</span>
                  <span class="tm-compare-bars" aria-hidden="true">
                    <span class="tm-you" style={{ transform: `scaleX(${(row.you / top).toFixed(3)})` }} />
                    <span class="tm-them" style={{ transform: `scaleX(${(row.league / top).toFixed(3)})` }} />
                  </span>
                  <span class="tm-compare-values">
                    <strong>{ROWS[row.key]!.show(row.you)}</strong> vs {ROWS[row.key]!.show(row.league)}
                  </span>
                  <span class="tm-place">
                    {ordinal(row.place)} of {row.of}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <p class="tm-legend" aria-hidden="true">
          <span class="tm-you-key" /> You <span class="tm-them-key" /> League average
        </p>
      </Card>
    </div>
  );
}
