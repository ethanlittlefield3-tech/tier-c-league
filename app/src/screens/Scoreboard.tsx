import { useEffect, useMemo, useState } from 'preact/hooks';
import { MODE_NAMES, RUMBLE_NAMES, type GroupMode, type RumbleItem } from '@tcl/engine';
import { CarArt } from '../art/car/CarArt.tsx';
import { STARTER_CAR, drawBoost, type CarParts } from '../art/car/draw.ts';
import { HouseArt } from '../art/dayIcons.tsx';
import { ItemIcon } from '../art/itemIcons.tsx';
import { formatPoints } from '../today/model.ts';
import { Rolling, stillMotion } from '../ui/parts.tsx';
import { recall, remember } from '../storage.ts';
import { LASTING, motionOf, type CarFx } from '../today/carfx.ts';
import type { TrickId } from '../today/tricks.ts';
import type { DayCell } from '../today/week.ts';
import { leadText, meterText } from './WeekStrip.tsx';
import './week.css';
import './scoreboard.css';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** A side's day so far, for its dial: goals in, screen time logged, and a rest day (goals off). */
export interface Boost {
  goals: number;
  screen: boolean;
  rest: boolean;
}

export interface BoardSide {
  name: string;
  car: Partial<CarParts> | null | undefined;
  stickers?: Partial<Record<string, { until?: unknown }>> | null;
  points: number;
  beers: number;
  boost: Boost;
}

/** How full a dial is, from 0 to 1: a quarter for each goal in and for screen time. */
const fullness = (boost: Boost) => (boost.goals + (boost.screen ? 1 : 0)) / 4;

/** One quarter of the dial: four slices of 80 degrees, from the top, with gaps. */
function slice(index: number): string {
  const point = (degrees: number) => {
    const radians = ((degrees - 90) * Math.PI) / 180;
    return `${(20 + 16 * Math.cos(radians)).toFixed(2)} ${(20 + 16 * Math.sin(radians)).toFixed(2)}`;
  };
  const start = index * 90 + 5;
  return `M ${point(start)} A 16 16 0 0 1 ${point(start + 80)}`;
}

/**
 * The day dial (the commish's requests, 2026-11-27): a slice for each goal in
 * today and one for screen time, so you can see at a glance how a side's day
 * is going. Full, it reads 100 in gold. On a rest day the goal slices rest.
 */
export function DayDial(props: { boost: Boost; label: string }) {
  const { boost } = props;
  return (
    <span class="boost" role="img" aria-label={props.label} data-full={boost.goals === 3 && boost.screen} data-rest={boost.rest}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <path class="boost-slice" data-on={index < boost.goals} d={slice(index)} />
        ))}
        <path class="boost-slice boost-screen" data-on={boost.screen} d={slice(3)} />
      </svg>
      <span class="boost-value" aria-hidden="true">
        {boost.rest ? 'Rest' : <Rolling value={fullness(boost)} text={String(Math.round(fullness(boost) * 100))} />}
      </span>
    </span>
  );
}

/** A goal that counts: hit, or counted by a power-up. */
const GOAL_IN = new Set<string>(['hit', 'boosted', 'swappedIn']);

/** Today's dial for a side: the goals in, whether screen time is logged, and a rest day. */
export function boostOf(cells: readonly { today: boolean; rest: boolean; score: { goals: Record<string, string>; screen: { state: string } } | null }[]): Boost {
  const today = cells.find((cell) => cell.today);
  if (!today) return { goals: 0, screen: false, rest: false };
  return {
    goals: today.rest ? 0 : Object.values(today.score?.goals ?? {}).filter((state) => GOAL_IN.has(state)).length,
    screen: today.score?.screen.state === 'logged',
    rest: today.rest,
  };
}

/** A trick for your car to play: `n` changes each time, so the same trick can play again. */
export interface CarTrick {
  id: TrickId;
  name: string;
  n: number;
}

/**
 * The effects landing on a car now: each plays once per phone per day (kept
 * under `key`), then the lasting ones rest on the car. Under reduced motion
 * nothing lands; the lasting ones just show.
 */
function useArrivals(fx: readonly CarFx[], key: string | null | undefined): ReadonlySet<CarFx> {
  const [arriving, setArriving] = useState<ReadonlySet<CarFx>>(new Set());
  const list = fx.join();
  useEffect(() => {
    if (!key) return;
    const fresh = fx.filter((each) => !recall(`${key}.${each}`));
    if (fresh.length === 0) return;
    for (const each of fresh) remember(`${key}.${each}`, '1');
    if (stillMotion()) return;
    setArriving(new Set(fresh));
    const done = setTimeout(() => setArriving(new Set()), 1800);
    return () => clearTimeout(done);
  }, [list, key]);
  return arriving;
}

/** Rule One's shield: a bubble round the car. */
const Shield = (props: { landing?: true }) => (
  <svg class="fx-shield" viewBox="0 0 100 64" aria-hidden="true" data-landing={props.landing}>
    <ellipse cx="50" cy="32" rx="47" ry="29" class="fx-shield-fill" />
    <path d="M 18 18 Q 34 6 56 6" class="fx-shield-shine" />
  </svg>
);

/** Freeze: frost over the car, with a few crystals. */
const Frost = (props: { landing?: true }) => (
  <svg class="fx-frost" viewBox="0 0 72 44" aria-hidden="true" data-landing={props.landing}>
    <rect x="4" y="8" width="64" height="32" rx="12" class="fx-frost-fill" />
    {(
      [
        [16, 18, 4],
        [36, 14, 5],
        [56, 22, 4],
        [26, 32, 3],
        [48, 34, 3],
      ] as const
    ).map(([x, y, r]) => (
      <g class="fx-frost-crystal" transform={`translate(${x} ${y})`}>
        <path d={`M ${-r} 0 H ${r} M 0 ${-r} V ${r} M ${-r * 0.7} ${-r * 0.7} L ${r * 0.7} ${r * 0.7} M ${-r * 0.7} ${r * 0.7} L ${r * 0.7} ${-r * 0.7}`} />
      </g>
    ))}
  </svg>
);

/** Spike: studs along the bottom of the wheels. */
const Spikes = (props: { landing?: true }) => (
  <svg class="fx-spikes" viewBox="0 0 72 12" aria-hidden="true" data-landing={props.landing}>
    <path d="M 8 4 L 11 11 L 14 4 L 17 11 L 20 4 L 23 11 L 26 4 M 46 4 L 49 11 L 52 4 L 55 11 L 58 4 L 61 11 L 64 4" />
  </svg>
);

/** A hit landing: a comic star. */
const Pow = () => (
  <svg class="fx-pow" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M20 2 L24 14 L37 10 L28 20 L38 29 L25 27 L22 39 L17 28 L5 33 L11 22 L2 13 L15 14 Z" />
  </svg>
);

/** Tornado: wind wrapping the car. */
const Swirl = () => (
  <svg class="fx-swirl" viewBox="0 0 80 50" aria-hidden="true">
    <path d="M 10 25 A 30 14 0 1 1 70 25" />
    <path d="M 18 33 A 22 10 0 1 0 62 33" />
  </svg>
);

/**
 * A side's car, with its own boost and trail from the Garage streaming behind
 * it, growing as its dial fills (the commish's request, 2026-11-28), and
 * today's Rumble item on its roof. Layers, outside in (each moves on its own,
 * so a trick, a power-up and a lead change can play at once): the lead-change
 * lurch, the goal trick, a power-up landing, then Aerial's lift.
 */
function BoardCar(props: { side: BoardSide; team: 'blue' | 'orange'; item?: RumbleItem | null; fx?: readonly CarFx[]; fxKey?: string | null; trick?: CarTrick | null }) {
  const level = fullness(props.side.boost);
  const car = { ...STARTER_CAR, ...(props.side.car ?? {}) };
  const flame = useMemo(() => drawBoost(car, { team: props.team }), [car.boost, car.trail, props.team]);
  const fx = props.fx ?? [];
  const arriving = useArrivals(fx, props.fxKey);
  const on = (each: CarFx) => fx.includes(each);
  const landing = (each: CarFx) => arriving.has(each) || undefined;
  const trick = props.trick && !stillMotion() ? props.trick : null;
  return (
    <span class="board-car" data-team={props.team} data-fx={fx.filter((each) => LASTING.has(each)).join(' ') || undefined}>
      <span class="board-trick" key={trick?.n ?? 0} data-trick={trick?.id}>
        <span class="board-fx" data-motion={motionOf(arriving) ?? undefined}>
          <span class="fx-ground" aria-hidden="true" />
          {on('fullBoost') && <span class="fx-pad" aria-hidden="true" data-landing={landing('fullBoost')} />}
          {arriving.has('fullBoost') && <span class="fx-flare" aria-hidden="true" />}
          <span class="board-lift" data-landing={landing('aerial')}>
            <span class="board-flame" aria-hidden="true" data-boost={car.boost} data-trail={car.trail} style={{ transform: `scaleX(${level.toFixed(2)})`, opacity: level > 0 ? 1 : 0 }} dangerouslySetInnerHTML={{ __html: flame }} />
            <CarArt parts={props.side.car} stickers={props.side.stickers} team={props.team} bare class="board-car-art" />
            {on('aerial') && <span class="fx-air" aria-hidden="true" />}
            {on('spikes') && <Spikes landing={landing('spikes')} />}
            {on('frozen') && <Frost landing={landing('frozen')} />}
            {on('ruleOne') && <Shield landing={landing('ruleOne')} />}
            {props.item && (
              <span class="board-item" title={RUMBLE_NAMES[props.item]}>
                <ItemIcon item={props.item} />
              </span>
            )}
          </span>
          {(arriving.has('punched') || arriving.has('kicked')) && <Pow />}
          {arriving.has('twister') && <Swirl />}
        </span>
      </span>
      {trick && (
        <span class="trick-name" key={`name-${trick.n}`} aria-hidden="true">
          {trick.name}
        </span>
      )}
    </span>
  );
}

/** Who leads, from your side: `null` on level points. */
const leaderOf = (me: number, them: number): 'me' | 'them' | null => (me > them ? 'me' : me < them ? 'them' : null);

/**
 * The lead-change flash (the commish's request, 2026-12-02): when the lead
 * passes from one side to the other, live or since this phone last looked.
 * The leader is kept on this phone under `key`, once the scores have held
 * still for a moment, so a slow load never fakes one. Level points change
 * nothing: the lead has to pass.
 */
function useLeadFlash(key: string | null | undefined, leader: 'me' | 'them' | null): { who: 'me' | 'them'; n: number } | null {
  const [flash, setFlash] = useState<{ who: 'me' | 'them'; n: number } | null>(null);
  useEffect(() => {
    if (!key || !leader) return;
    const settle = setTimeout(() => {
      const before = recall(key);
      remember(key, leader);
      if (before && before !== leader) setFlash((current) => ({ who: leader, n: (current?.n ?? 0) + 1 }));
    }, 700);
    return () => clearTimeout(settle);
  }, [key, leader]);
  useEffect(() => {
    if (!flash) return;
    const done = setTimeout(() => setFlash(null), 2400);
    return () => clearTimeout(done);
  }, [flash]);
  return flash;
}

export const dayWords = (boost: Boost) => `${boost.rest ? 'rest day' : `${boost.goals} of 3 goals in`}, screen time ${boost.screen ? 'logged' : 'not logged'}`;

const goalsWords = dayWords;

/** The House scores an average, shown to a tenth. */
const tenth = (points: number) => Math.round(points * 10) / 10;

/**
 * Game Day's scoreboard (the commish's request, 2026-11-27): you against your
 * opponent this week, each car with its boost gauge for today, the win meter
 * and your seven days. A tap on your opponent's side opens their day.
 */
export function Scoreboard(props: {
  week: number;
  /** A group-play 1v1 (Rumble or Drop Shot) names its mode in the header. */
  mode?: GroupMode | null;
  /** Rumble: today's item on each side, shown on the cars. */
  items?: { mine: RumbleItem | null; theirs: RumbleItem | null } | null;
  /** "Thu · Live", or "Week over". */
  status: string;
  me: BoardSide;
  /** Your opponent, or The House, which scores the league's average and has no day of its own to open. */
  them: BoardSide & { nemesis: boolean; house?: boolean };
  /** Your share of the win meter, or null once no day is left. */
  meter: number | null;
  /** "All-time against Maya: 1–0–2". */
  record: string;
  cells: DayCell[];
  onOpponent?: () => void;
  /** Today's power-ups on each car, and where this phone keeps which it has already played. */
  fx?: { mine: readonly CarFx[]; theirs: readonly CarFx[]; key: string | null } | null;
  /** A trick for your car, as a goal goes in. */
  trick?: CarTrick | null;
  /** Where this phone keeps who led, once the scores are ready: no key, no flash. */
  leadKey?: string | null;
}) {
  const { me, them } = props;
  const flash = useLeadFlash(props.leadKey, leaderOf(me.points, them.points));
  return (
    <section class="week board" aria-labelledby="week-title" data-lead-flash={flash?.who}>
      <div class="board-head">
        <h2 id="week-title">
          Week {props.week}
          {props.mode && <span class="board-mode">: {MODE_NAMES[props.mode]}</span>}
        </h2>
        <span class="board-status">{props.status}</span>
      </div>
      <div class="board-sides">
        <div class="board-side week-side week-me" data-team="blue">
          <BoardCar side={me} team="blue" item={props.items?.mine} fx={props.fx?.mine} fxKey={props.fx?.key && `${props.fx.key}.me`} trick={props.trick} />
          <DayDial boost={me.boost} label={`Your day: ${goalsWords(me.boost)}`} />
          <span class="board-name">You</span>
          <strong class="board-points">
            <Rolling value={me.points} text={formatPoints(me.points)} />
          </strong>
        </div>
        <span class="board-vs" aria-hidden="true">
          VS
        </span>
        {them.house ? (
          <div class="board-side week-side week-them" data-team="orange" data-house="true">
            <span class="board-car" data-team="orange">
              <HouseArt class="board-car-art board-house" />
            </span>
            <span class="boost boost-house" role="img" aria-label="The House scores the league's average">
              <span class="boost-value" aria-hidden="true">
                AVG
              </span>
            </span>
            <span class="board-name">The House</span>
            <strong class="board-points">
              <Rolling value={tenth(them.points)} text={formatPoints(tenth(them.points))} />
            </strong>
          </div>
        ) : (
          <button type="button" class="board-side week-side week-them" data-team="orange" aria-label={`See ${them.name}'s day: ${formatPoints(them.points)} this week, ${goalsWords(them.boost)}`} onClick={props.onOpponent}>
            <BoardCar side={them} team="orange" item={props.items?.theirs} fx={props.fx?.theirs} fxKey={props.fx?.key && `${props.fx.key}.them`} />
            <DayDial boost={them.boost} label={`${them.name}'s day: ${goalsWords(them.boost)}`} />
            <span class="board-name">
              {them.name}
              {them.nemesis && (
                <span class="match-nemesis">
                  <span role="img" aria-hidden="true">
                    💀
                  </span>{' '}
                  Nemesis
                </span>
              )}
            </span>
            <strong class="board-points">
              <Rolling value={them.points} text={formatPoints(them.points)} />
            </strong>
            <span class="board-tap" aria-hidden="true">
              Tap for their day
            </span>
          </button>
        )}
      </div>
      <div class="board-lead">
        <p class="week-lead">{leadText(me, them, them.name)}</p>
        {props.meter !== null && (
          <p class="meter-text" aria-hidden="true">
            {meterText(props.meter, them.name)}
          </p>
        )}
      </div>
      {props.meter !== null && (
        <div class="meter" role="meter" aria-label="Win meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(props.meter * 100)} aria-valuetext={meterText(props.meter, them.name)}>
          <div class="meter-bar" aria-hidden="true">
            <span class="meter-me" style={{ transform: `scaleX(${props.meter.toFixed(3)})` }} />
            {flash && <span class="meter-flash" key={flash.n} data-who={flash.who} />}
          </div>
        </div>
      )}
      <ol class="week-days">
        {props.cells.map((cell) => (
          <li data-state={cell.state} data-today={cell.today} data-rest={cell.rest} aria-label={`${NAMES[cell.dayIndex]}: ${cell.score ? formatPoints(cell.score.total) : 'not started'}${cell.rest ? ', rest day' : ''}`}>
            <span class="week-letter" aria-hidden="true">
              {LETTERS[cell.dayIndex]}
            </span>
            <span class="week-cell" aria-hidden="true" data-sign={!cell.score ? 'none' : cell.score.total > 0 ? 'up' : cell.score.total < 0 ? 'down' : 'zero'}>
              {cell.score ? formatPoints(cell.score.total) : cell.rest ? 'R' : ''}
            </span>
          </li>
        ))}
      </ol>
      <p class="board-record">{props.record}</p>
      {flash && (
        <div class="lead-flash" key={flash.n} data-who={flash.who} aria-hidden="true">
          <span class="lead-streak" />
          <strong>{flash.who === 'me' ? 'You take the lead' : `${them.name} takes the lead`}</strong>
        </div>
      )}
      <p class="sr-only" role="status">
        {flash ? (flash.who === 'me' ? 'You took the lead.' : `${them.name} took the lead.`) : ''}
      </p>
    </section>
  );
}
