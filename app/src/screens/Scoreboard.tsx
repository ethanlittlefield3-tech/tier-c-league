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

/** Rule One's shield: a bubble of hexagons round the car, with light sweeping across it. */
const Shield = (props: { landing?: true; team: string }) => {
  const id = `shield-${props.team}`;
  return (
    <svg class="fx-shield" viewBox="0 0 100 64" aria-hidden="true" data-landing={props.landing}>
      <defs>
        <pattern id={`${id}-hex`} width="9" height="15.6" patternUnits="userSpaceOnUse">
          <path d="M4.5 0 L9 2.6 V7.8 L4.5 10.4 L0 7.8 V2.6 Z M4.5 10.4 V15.6" class="fx-shield-hex" />
        </pattern>
        <clipPath id={`${id}-clip`}>
          <ellipse cx="50" cy="32" rx="47" ry="29" />
        </clipPath>
        <linearGradient id={`${id}-sweep`} x1="0" x2="1">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="0.5" stop-color="#ffffff" stop-opacity="0.55" />
          <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="32" rx="47" ry="29" class="fx-shield-fill" />
      <g clip-path={`url(#${id}-clip)`}>
        <rect x="0" y="0" width="100" height="64" fill={`url(#${id}-hex)`} />
        <rect class="fx-shield-sweep" x="-30" y="-10" width="28" height="84" fill={`url(#${id}-sweep)`} transform="skewX(-20)" />
      </g>
      <ellipse cx="50" cy="32" rx="47" ry="29" class="fx-shield-rim" />
      <path d="M 16 20 Q 32 6 56 5" class="fx-shield-shine" />
    </svg>
  );
};

/** Freeze: frost over the car, crystals that glint, and icicles off its underside. */
const Frost = (props: { landing?: true }) => (
  <svg class="fx-frost" viewBox="0 0 72 50" aria-hidden="true" data-landing={props.landing}>
    <rect x="3" y="7" width="66" height="33" rx="12" class="fx-frost-fill" />
    <path d="M10 40 L12.5 47 L15 40 M22 40 L24 45 L26 40 M37 40 L39.5 48 L42 40 M51 40 L53 44.5 L55 40 M60 40 L62 46 L64 40" class="fx-frost-icicles" />
    {(
      [
        [15, 17, 4.5],
        [35, 13, 5.5],
        [56, 20, 4.5],
        [25, 31, 3],
        [47, 32, 3.5],
      ] as const
    ).map(([x, y, r], index) => (
      <g transform={`translate(${x} ${y})`}>
        <path class="fx-frost-crystal" style={{ animationDelay: `${index * 0.45}s` }} d={`M ${-r} 0 H ${r} M 0 ${-r} V ${r} M ${-r * 0.7} ${-r * 0.7} L ${r * 0.7} ${r * 0.7} M ${-r * 0.7} ${r * 0.7} L ${r * 0.7} ${-r * 0.7}`} />
      </g>
    ))}
  </svg>
);

/** Aerial: two thrusters firing under the car. */
const Thrusters = () => (
  <span class="fx-thrusters" aria-hidden="true">
    {[0, 1].map(() => (
      <svg class="fx-thrust" viewBox="0 0 12 22">
        <path d="M1 0 H11 L6 22 Z" class="fx-thrust-outer" />
        <path d="M3.5 0 H8.5 L6 13 Z" class="fx-thrust-inner" />
      </svg>
    ))}
  </span>
);

/** A hit landing: a comic star. */
const Pow = () => (
  <svg class="fx-pow" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M20 2 L24 14 L37 10 L28 20 L38 29 L25 27 L22 39 L17 28 L5 33 L11 22 L2 13 L15 14 Z" />
    <path d="M20 10 L22 17 L29 15 L24 20 L29 25 L22 24 L20 31 L18 24 L11 26 L15 20 L11 15 L18 17 Z" class="fx-pow-core" />
  </svg>
);

/** Punch: a glove swinging in from your opponent's side. */
const Glove = () => (
  <svg class="fx-glove" viewBox="0 0 40 28" aria-hidden="true">
    <rect x="0" y="7" width="9" height="14" rx="2" class="fx-glove-cuff" />
    <path d="M8 7 Q8 2 14 2 H26 Q37 2 37 13 Q37 25 25 25 H14 Q8 25 8 20 Z" class="fx-glove-mitt" />
    <path d="M15 6 Q22 3.5 30 6" class="fx-glove-shine" />
    <path d="M27 15 Q23 19 17 17" class="fx-glove-crease" />
  </svg>
);

/** Boot: a boot kicking in. */
const Kick = () => (
  <svg class="fx-kick" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M13 2 H25 V20 Q25 24 30 25 L35 26.5 Q39 27.5 39 32 V33 H8 V22 Q8 19.5 10 17.5 L13 14 Z" class="fx-kick-boot" />
    <rect x="7" y="32.5" width="33" height="5" rx="1.6" class="fx-kick-sole" />
    <path d="M13 8 H25 M13 13 H25" class="fx-kick-laces" />
  </svg>
);

/** Tornado: a funnel of wind with bits caught in it. */
const Twister = () => (
  <svg class="fx-twister" viewBox="0 0 70 60" aria-hidden="true">
    <path d="M6 6 Q35 -2 64 6 Q58 22 46 30 Q40 42 37 56 Q33 42 26 30 Q12 22 6 6 Z" class="fx-twister-body" />
    {[10, 20, 30, 40].map((y, index) => (
      <ellipse class="fx-twister-band" cx="35" cy={y} rx={26 - index * 5.5} ry={3 - index * 0.4} style={{ animationDelay: `${index * -0.12}s` }} />
    ))}
    <circle class="fx-twister-bit" cx="12" cy="14" r="1.6" />
    <circle class="fx-twister-bit" cx="56" cy="22" r="1.3" />
    <rect class="fx-twister-bit" x="44" y="9" width="3" height="2" rx="0.6" />
  </svg>
);

/** Magnet: a horseshoe magnet pulling the car in, its field pulsing. */
const Magnet = () => (
  <span class="fx-magnet" aria-hidden="true">
    <svg class="fx-magnet-shoe" viewBox="0 0 40 40">
      <path d="M8 4 H16 V22 Q16 28 22 28 Q28 28 28 22 V4 H36 V22 Q36 36 22 36 Q8 36 8 22 Z" class="fx-magnet-body" />
      <rect x="8" y="4" width="8" height="6" class="fx-magnet-tip" />
      <rect x="28" y="4" width="8" height="6" class="fx-magnet-tip" />
    </svg>
    <svg class="fx-magnet-field" viewBox="0 0 30 40">
      <path d="M4 8 Q14 20 4 32 M12 4 Q26 20 12 36" />
    </svg>
  </span>
);

/** Swap: two arrows chasing each other. */
const SwapArrows = () => (
  <svg class="fx-swap" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M8 16 A13 13 0 0 1 31 12 M31 12 L31 5 M31 12 L24 12" />
    <path d="M32 24 A13 13 0 0 1 9 28 M9 28 L9 35 M9 28 L16 28" />
  </svg>
);

/** Full Boost landing: sparks thrown off the back of the car. */
const Sparks = () => (
  <span class="fx-sparks" aria-hidden="true">
    {[
      [-26, -10],
      [-30, 2],
      [-22, 10],
      [-34, -4],
      [-18, -14],
      [-28, 12],
    ].map(([x, y], index) => (
      <i style={{ '--sx': `${x}px`, '--sy': `${y}px`, animationDelay: `${index * 40}ms` }} />
    ))}
  </span>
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
      {trick && (
        <span class="trick-dust" key={`dust-${trick.n}`} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      )}
      <span class="board-trick" key={trick?.n ?? 0} data-trick={trick?.id}>
        <span class="board-fx" data-motion={motionOf(arriving) ?? undefined}>
          <span class="fx-ground" aria-hidden="true" />
          {on('fullBoost') && (
            <span class="fx-pad" aria-hidden="true" data-landing={landing('fullBoost')}>
              <i />
              <i />
            </span>
          )}
          {arriving.has('fullBoost') && <span class="fx-flare" aria-hidden="true" />}
          {arriving.has('fullBoost') && <Sparks />}
          <span class="board-lift" data-landing={landing('aerial')}>
            {on('aerial') && <Thrusters />}
            <span class="board-flame" aria-hidden="true" data-boost={car.boost} data-trail={car.trail} style={{ transform: `scaleX(${level.toFixed(2)})`, opacity: level > 0 ? 1 : 0 }} dangerouslySetInnerHTML={{ __html: flame }} />
            <CarArt parts={props.side.car} stickers={props.side.stickers} team={props.team} bare class="board-car-art" spikes={on('spikes')} />
            {on('frozen') && <Frost landing={landing('frozen')} />}
            {on('ruleOne') && <Shield landing={landing('ruleOne')} team={props.team} />}
            {props.item && (
              <span class="board-item" title={RUMBLE_NAMES[props.item]}>
                <ItemIcon item={props.item} />
              </span>
            )}
          </span>
          {arriving.has('punched') && <Glove />}
          {arriving.has('kicked') && <Kick />}
          {(arriving.has('punched') || arriving.has('kicked')) && <Pow />}
          {arriving.has('twister') && <Twister />}
          {arriving.has('pulled') && <Magnet />}
          {arriving.has('swapped') && <SwapArrows />}
        </span>
      </span>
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
