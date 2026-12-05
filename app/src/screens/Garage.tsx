import { useEffect, useRef, useState } from 'preact/hooks';
import { ACCENT_ZONES, BADGES, RANK_DECAL, STARTER_PARTS, seasonDecals, type Badge, type Part, type PartSlot } from '@tcl/engine';
import { BackdropArt } from '../art/car/BackdropArt.tsx';
import { backdropOf } from '../art/car/backdrops.ts';
import { CarArt } from '../art/car/CarArt.tsx';
import { BurstIcon, GoalExplosion } from '../art/car/GoalExplosion.tsx';
import { Car3D } from '../art/car3d/Car3D.tsx';
import { STARTER_CAR, type CarParts } from '../art/car/draw.ts';
import { Swatch } from '../art/car/Swatch.tsx';
import { useDoc } from '../data/hooks.ts';
import type { Me, Trouble } from '../data/identity.ts';
import { loadData } from '../data/load.ts';
import { whyOf } from '../data/why.ts';
import { recall, remember } from '../storage.ts';
import { isNew, lastSeen } from '../ui/seen.ts';
import { nextUnlock } from '../garage/next.ts';
import { TIER_NAMES, tierOf } from '../garage/rarity.ts';
import { surpriseCar } from '../garage/surprise.ts';
import '../art/car/backdrops.css';
import './garage.css';

const TROUBLE: Record<Trouble, string> = {
  'not-open': 'The league is not open yet.',
  offline: 'No answer from the league. Check your signal and try again.',
  refused: 'The league said no. That part may not be yours yet.',
};

const SLOTS: { slot: PartSlot; name: string }[] = [
  { slot: 'body', name: 'Body' },
  { slot: 'paint', name: 'Paint' },
  { slot: 'paint2', name: 'Accent' },
  { slot: 'finish', name: 'Finish' },
  { slot: 'decal', name: 'Decal' },
  { slot: 'wheels', name: 'Wheels' },
  { slot: 'boost', name: 'Boost' },
  { slot: 'trail', name: 'Trail' },
  { slot: 'explosion', name: 'Explosion' },
  { slot: 'topper', name: 'Topper' },
  { slot: 'backdrop', name: 'Backdrop' },
];

/** What a slot's parts are called, for its count: "5 of 18 bodies unlocked". */
const PLURALS: Record<PartSlot, string> = {
  body: 'bodies',
  paint: 'paints',
  paint2: 'accent colors',
  finish: 'finishes',
  decal: 'decals',
  wheels: 'wheels',
  boost: 'boosts',
  trail: 'trails',
  explosion: 'goal explosions',
  topper: 'toppers',
  backdrop: 'backdrops',
};

/** A small picture for each slot, on its button. */
const SLOT_ICONS: Record<PartSlot, string> = {
  body: 'M3 15l2-5 4-2h6l3 3 3 1v3H3z M7 17a2 2 0 1 0 0 .1 M17 17a2 2 0 1 0 0 .1',
  paint: 'M5 19c3 0 4-2 4-4l7-7 3 3-7 7c-2 0-4 1-4 4z M14 6l3-3 4 4-3 3',
  paint2: 'M3 12h18 M3 16h18 M5 8h14',
  finish: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z',
  decal: 'M4 4h16v16H4z M8 14l3-4 3 3 2-2 2 3',
  wheels: 'M12 3a9 9 0 1 0 .1 0 M12 8a4 4 0 1 0 .1 0 M12 3v5 M12 16v5 M3 12h5 M16 12h5',
  boost: 'M21 12H9 M9 7l-6 5 6 5 M14 8l-3 4 3 4',
  trail: 'M20 12c-3-4-7-4-10 0s-7 4-8 0 M6 7a1 1 0 1 0 .1 0 M10 17a1 1 0 1 0 .1 0',
  explosion: 'M12 2v5 M12 17v5 M2 12h5 M17 12h5 M5 5l3 3 M16 16l3 3 M19 5l-3 3 M5 19l3-3',
  topper: 'M6 20h12 M9 20V10h6v10 M8 10l4-6 4 6',
  backdrop: 'M3 5h18v14H3z M3 15l5-5 4 4 3-3 6 6',
};

function SlotIcon(props: { slot: PartSlot }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={SLOT_ICONS[props.slot]} />
    </svg>
  );
}

interface Option {
  part: Part;
  /** Why it isn't yours yet, or `null` when it is. */
  locked: string | null;
  /** The badge that unlocks it, for its label. */
  badge: Badge | null;
  /** Unlocked since your last visit to the Garage. */
  fresh?: boolean;
}

/** New parts first, then the rest of yours, then what is still locked, each in catalog order. */
const placeOf = (option: Option) => (option.fresh ? 0 : option.locked ? 2 : 1);

/**
 * Every part in a slot: the starter kit, then what badges unlock, then (for
 * decals) your rank's emblem and a decal for each season you finished.
 */
function partsFor(slot: PartSlot, profile: { badges: Record<string, unknown>; rank: string | null; seasons: Record<string, number> }): Option[] {
  const options: Option[] = [
    ...STARTER_PARTS.filter((part) => part.slot === slot).map((part) => ({ part, locked: null, badge: null })),
    ...BADGES.flatMap((badge) => badge.unlocks.filter((part) => part.slot === slot).map((part) => ({ part, badge, locked: profile.badges[badge.id] === undefined ? `Earn ${badge.name} to keep it: ${badge.how}.` : null }))),
  ];
  if (slot !== 'decal') return options;
  const seasons = seasonDecals(profile.seasons);
  return [
    ...options,
    { part: RANK_DECAL, badge: null, locked: profile.rank ? null : 'Your rank emblem is yours once your first week is final.' },
    ...(seasons.length > 0
      ? seasons.map((part) => ({ part, badge: null, locked: null }))
      : [{ part: { slot: 'decal' as const, id: `season-s1-${new Date().getFullYear()}`, name: 'Season decal' }, badge: null, locked: 'Finish a season to get its decal, with its number and year.' }]),
  ];
}

/** How far a drag turns the car: degrees for each pixel. */
const TURN_PER_PIXEL = 0.9;

/** The side the car rests on: every half turn shows its other side. */
const settle = (angle: number) => Math.round(angle / 180) * 180;

/** How wide the car looks from an angle; it never quite vanishes edge-on. */
function face(angle: number): number {
  const width = Math.cos((angle * Math.PI) / 180);
  return Math.sign(width || 1) * Math.max(Math.abs(width), 0.08);
}

/** Where the turntable's own turn has the car right now, so a grab starts from there. */
function angleOf(element: Element | null): number {
  if (!element) return 0;
  const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
  return (Math.acos(Math.max(-1, Math.min(1, matrix.a))) * 180) / Math.PI;
}

/** The slot after (or before) one, round the row. */
const stepSlot = (slot: PartSlot, by: 1 | -1): PartSlot => SLOTS[(SLOTS.findIndex((each) => each.slot === slot) + by + SLOTS.length) % SLOTS.length]!.slot;

/** This phone's choice of the 3D view. */
const SOLID_KEY = 'tcl.garage.3d';

/** How a part changing shows on the car: wheels spin on, a topper drops on, paint wipes across, a decal stamps on, a new body drops in. */
const SWAPS: Partial<Record<PartSlot, string>> = { body: 'body', paint: 'wipe', paint2: 'wipe', finish: 'wipe', decal: 'decal', wheels: 'wheels', topper: 'topper', boost: 'boost', trail: 'boost', backdrop: 'backdrop' };

/**
 * The Garage (SCOPE.md, "Garage and achievements"; reworked at the commish's
 * request, 2026-12-02): your car on its turntable, pinned at the top with a
 * row of slots under it, and the parts for the slot you're on below. A tap
 * puts a part on (and Undo takes it off); a locked part is tried on, with how
 * to earn it. Swipe the parts sideways for the next slot. Next unlock shows
 * the badge you're closest to; Surprise me builds a car from what you own to
 * try before you keep it. The stage, the tiles and the swap effects are
 * layers of their own, so richer art can drop in later.
 */
export function Garage(props: { me: Me }) {
  const profile = useDoc<{
    car?: Partial<CarParts>;
    badges?: Record<string, { at?: number }>;
    badgeProgress?: Record<string, [number, number]>;
    stickers?: Partial<Record<string, { until?: unknown }>>;
    rank?: string;
    seasons?: Record<string, number>;
  }>(`leagues/${props.me.league}/players/${props.me.player}`);
  const saved: CarParts = { ...STARTER_CAR, ...(profile.data?.car ?? {}) };
  const [draft, setDraft] = useState<CarParts | null>(null);
  const mine = draft ?? saved;
  // A locked part, tried on: it shows on the car, but is never saved.
  const [trying, setTrying] = useState<{ part: Part; why: string } | null>(null);
  // Surprise me: a whole car from your parts, shown until you keep it or go back.
  const [surprise, setSurprise] = useState<CarParts | null>(null);
  const car = surprise ?? (trying ? { ...mine, [trying.part.slot]: trying.part.id } : mine);
  // The slot you're on: one at a time, Body to start.
  const [slot, setSlot] = useState<PartSlot>('body');
  // Which way the parts slide in when you change slot.
  const [slide, setSlide] = useState<'next' | 'back' | 'none'>('none');
  // One step back: the car as it was before your last change.
  const [undo, setUndo] = useState<CarParts | null>(null);
  const [note, setNote] = useState<{ error: boolean; text: string } | null>(null);
  const [boom, setBoom] = useState(0);
  // A part going on plays on the car (wheels spin on, a topper drops on…).
  const [swap, setSwap] = useState<{ kind: string; n: number }>({ kind: 'none', n: 0 });
  const earned = profile.data?.badges ?? {};
  const progress = profile.data?.badgeProgress ?? {};
  // A part unlocked since your last visit is marked New, for the whole of this
  // visit. Opening the tab counts as the visit (see Frame's tabs).
  const [since] = useState(() => lastSeen(props.me, 'garage'));
  const freshBadge = (id: string) => isNew(earned[id]?.at, since);
  const freshSlots = new Set(BADGES.flatMap((badge) => (freshBadge(badge.id) ? badge.unlocks.map((part) => part.slot) : [])));

  // The turntable turns on its own until you take hold of it (SCOPE.md, "2.5D
  // art": you drag to spin the car). A drag turns it under your finger and lets
  // go on the nearest side; a tap, or Enter, turns it round.
  const [angle, setAngle] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const held = useRef<{ x: number; from: number; to: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const turning = useRef<HTMLSpanElement>(null);

  const grab = (event: PointerEvent) => {
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    const from = angle ?? angleOf(turning.current);
    held.current = { x: event.clientX, from, to: from, moved: false };
    dragged.current = false;
  };
  const drag = (event: PointerEvent) => {
    const hold = held.current;
    if (!hold) return;
    const distance = event.clientX - hold.x;
    if (!hold.moved && Math.abs(distance) < 6) return;
    hold.moved = true;
    hold.to = hold.from + distance * TURN_PER_PIXEL;
    setDragging(true);
    setAngle(hold.to);
  };
  const letGo = () => {
    const hold = held.current;
    held.current = null;
    if (!hold?.moved) return;
    dragged.current = true;
    setDragging(false);
    setAngle(settle(hold.to));
  };
  const turnRound = (event: MouseEvent) => {
    // The click that ends a drag is not a tap. A key press (no pointer, so no
    // count of clicks) always turns it.
    const afterDrag = dragged.current && event.detail > 0;
    dragged.current = false;
    if (afterDrag) return;
    setAngle(settle(angle ?? angleOf(turning.current)) + 180);
  };
  const side = angle === null ? undefined : (settle(angle) / 180) % 2 === 0 ? 'right' : 'left';

  // The 3D view (beta, the commish's request, 2026-12-04): this phone's choice,
  // kept. Only the Dart is built in 3D so far; any other body stays 2D.
  const [solid, setSolid] = useState(() => recall(SOLID_KEY) === '1');
  const [solidState, setSolidState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const solidOn = solid && solidState !== 'failed' && car.body === 'dart';
  // Each time the 3D car comes back (the Dart picked again), the 2D one shows until it's drawn.
  useEffect(() => {
    if (solidOn) setSolidState((state) => (state === 'failed' ? state : 'loading'));
  }, [solidOn]);
  const toggleSolid = () => {
    const next = !solid;
    setSolid(next);
    setSolidState('loading');
    remember(SOLID_KEY, next ? '1' : '0');
  };

  const showSwap = (kind: string | undefined) => setSwap((last) => ({ kind: kind ?? 'none', n: last.n + 1 }));

  /** Goes to a slot, sliding its parts in from the side it's on. */
  const goTo = (next: PartSlot) => {
    if (next === slot) return;
    const from = SLOTS.findIndex((each) => each.slot === slot);
    const to = SLOTS.findIndex((each) => each.slot === next);
    setSlide(to > from ? 'next' : 'back');
    setSlot(next);
  };

  const pick = (part: Part, locked: string | null) => {
    setSurprise(null);
    if (locked) {
      setTrying({ part, why: locked });
      setNote(null);
      showSwap(SWAPS[part.slot]);
      if (part.slot === 'explosion') setBoom((count) => count + 1);
      return;
    }
    if (part.slot === 'explosion') setBoom((count) => count + 1);
    showSwap(SWAPS[part.slot]);
    change({ ...mine, [part.slot]: part.id }, `${part.name} is on your car.`);
  };

  /** Saves a change to your car at once, and keeps the car before it for Undo. */
  const change = (next: CarParts, done: string, before: CarParts | null = mine) => {
    setTrying(null);
    setSurprise(null);
    setDraft(next);
    setNote(null);
    setUndo(before);
    void loadData()
      .then((api) => api.saveCar(props.me, next))
      .then(() => setNote({ error: false, text: done }))
      .catch((failure: unknown) => {
        setDraft(null);
        setUndo(null);
        setNote({ error: true, text: TROUBLE[whyOf(failure)] });
      });
  };

  // Where the accent goes (ruling R22): each place is on or off, saved at once.
  const toggleZone = (zone: string) => {
    const zones = mine.accents.includes(zone) ? mine.accents.filter((each) => each !== zone) : [...mine.accents, zone];
    showSwap('wipe');
    change({ ...mine, accents: zones }, zones.length ? `Accent on: ${zones.map((each) => ACCENT_ZONES.find((found) => found.id === each)?.name.toLowerCase()).join(', ')}.` : 'No accent anywhere.');
  };

  const profileParts = { badges: earned, rank: profile.data?.rank ?? null, seasons: profile.data?.seasons ?? {} };
  /** What a slot holds now, for its button and the parts' heading. */
  const nowIn = (each: PartSlot) => {
    const id = String(mine[each as keyof CarParts] ?? '');
    const name = partsFor(each, profileParts).find((option) => option.part.id === id)?.part.name ?? id;
    return each === 'paint2' && id !== 'none' ? `${name} · ${mine.accents.length || 'no'} ${mine.accents.length === 1 ? 'place' : 'places'}` : name;
  };

  // Surprise me: a car from what you own, to try before you keep it.
  const rollSurprise = () => {
    const owned = Object.fromEntries(
      SLOTS.map(({ slot: each }) => [
        each,
        partsFor(each, profileParts)
          .filter((option) => !option.locked)
          .map((option) => option.part.id),
      ]),
    ) as Record<PartSlot, string[]>;
    setTrying(null);
    setNote(null);
    setSurprise(surpriseCar(owned, Math.random));
    showSwap('body');
  };

  const next = nextUnlock({ earned, progress });
  const options = partsFor(slot, profileParts)
    .map((option) => ({ ...option, fresh: option.badge !== null && !option.locked && freshBadge(option.badge.id) }))
    .sort((a, b) => placeOf(a) - placeOf(b));
  const unlocked = options.filter((option) => !option.locked).length;
  const count = Object.keys(earned).length;
  const slotName = SLOTS.find((each) => each.slot === slot)!.name;

  // Swipe the parts sideways for the next slot, or the one before.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swipeStart = (event: PointerEvent) => {
    swipe.current = { x: event.clientX, y: event.clientY };
  };
  const swipeEnd = (event: PointerEvent) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    goTo(stepSlot(slot, dx < 0 ? 1 : -1));
  };

  return (
    <div class="garage">
      {/* The car stays in view at the top, with the slots under it, while you change it. */}
      <div class="garage-dock">
        <section
          class="garage-stage backdrop"
          data-backdrop={backdropOf(car.backdrop)}
          data-swap={swap.kind === 'backdrop' ? 'backdrop' : undefined}
          data-solid={solidOn ? solidState : undefined}
          key={swap.kind === 'backdrop' ? `stage-${swap.n}` : 'stage'}
          aria-label="Your car"
        >
          <BackdropArt kind={backdropOf(car.backdrop)} />
          <button
            type="button"
            class="garage-turntable"
            data-turn={angle === null ? 'auto' : dragging ? 'drag' : 'rest'}
            aria-label="Turn your car"
            onPointerDown={grab}
            onPointerMove={drag}
            onPointerUp={letGo}
            onPointerCancel={letGo}
            onClick={turnRound}
          >
            <span class="garage-platform" aria-hidden="true">
              <span class="garage-dial" style={angle === null ? undefined : { transform: `rotate(${Math.round(angle)}deg)` }}>
                <span class="garage-ring" />
              </span>
            </span>
            <span ref={turning} class="garage-turn" data-side={side} data-mirrored={angle !== null && face(angle) < 0} style={angle === null ? undefined : { transform: `scaleX(${face(angle).toFixed(3)})` }}>
              <span class="garage-swap" key={swap.n} data-swap={swap.n > 0 ? swap.kind : undefined}>
                <CarArt parts={car} stickers={profile.data?.stickers} rank={profile.data?.rank} class="garage-car" />
                {swap.kind === 'wipe' && <span class="garage-wipe" aria-hidden="true" />}
              </span>
            </span>
          </button>
          {solidOn && <Car3D parts={car} swap={swap} onReady={() => setSolidState('ready')} onFail={() => setSolidState('failed')} />}
          {boom > 0 && <GoalExplosion key={boom} kind={car.explosion} class="garage-boom" />}
          <button type="button" class="garage-view" aria-pressed={solid} aria-label="3D view (beta)" onClick={toggleSolid}>
            3D <span>beta</span>
          </button>
          {solid && (solidState === 'failed' || car.body !== 'dart') && (
            <p class="garage-view-note" role="status">
              {solidState === 'failed' ? "3D isn't available on this phone." : 'Only the Dart is in 3D so far.'}
            </p>
          )}
          <button type="button" class="garage-dice" aria-label="Surprise me: a car from your parts" onClick={rollSurprise}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
              <circle cx="8.5" cy="8.5" r="1.4" />
              <circle cx="15.5" cy="15.5" r="1.4" />
              <circle cx="12" cy="12" r="1.4" />
              <circle cx="15.5" cy="8.5" r="1.4" />
              <circle cx="8.5" cy="15.5" r="1.4" />
            </svg>
          </button>
        </section>
        <div class="garage-hud">
          {surprise ? (
            <div class="garage-trying garage-surprise">
              <p role="status">
                <strong>A surprise build</strong>, from your parts. Keep it?
              </p>
              <div class="garage-surprise-actions">
                <button type="button" class="garage-chip garage-chip-on" onClick={() => change(surprise, 'Your surprise build is on your car.')}>
                  Keep it
                </button>
                <button type="button" class="garage-chip" onClick={rollSurprise}>
                  Roll again
                </button>
                <button type="button" class="btn-quiet" onClick={() => setSurprise(null)}>
                  Back to my car
                </button>
              </div>
            </div>
          ) : trying ? (
            <div class="garage-trying">
              <p role="status">
                <strong>Trying on {trying.part.name}.</strong> {trying.why}
              </p>
              <button type="button" class="btn-quiet" onClick={() => setTrying(null)}>
                Back to my car
              </button>
            </div>
          ) : note ? (
            <div class="garage-noted">
              <p class={note.error ? 'field-error' : 'panel-text garage-note'} role={note.error ? 'alert' : 'status'}>
                {note.text}
              </p>
              {undo && !note.error && (
                <button type="button" class="garage-undo" onClick={() => change(undo, 'Undone.', null)}>
                  Undo
                </button>
              )}
            </div>
          ) : (
            <p class="garage-count">
              {count} of {BADGES.length} badges earned. Each one unlocks a part.
            </p>
          )}
        </div>
        {/* The slots, in a row under the car: the one you're on is lit. */}
        <div class="garage-rail" role="group" aria-label="Part">
          {SLOTS.map(({ slot: each, name }) => (
            <button key={each} type="button" class="garage-slot" aria-label={name} aria-pressed={slot === each} aria-describedby={freshSlots.has(each) ? `garage-now-${each} garage-new-note` : `garage-now-${each}`} onClick={() => goTo(each)}>
              <SlotIcon slot={each} />
              <span class="garage-slot-name">{name}</span>
              <span class="sr-only" id={`garage-now-${each}`}>
                {nowIn(each)}
              </span>
              {freshSlots.has(each) && <span class="garage-dot" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
      <span id="garage-new-note" hidden>
        New since your last visit
      </span>

      {next && (
        <section class="garage-next" aria-label="Next unlock">
          <span class="garage-next-label">Next unlock</span>
          <span class="garage-next-what">
            <strong>{next.part.name}</strong>
            <span>
              {next.badge.name}: {next.badge.how}
            </span>
          </span>
          {next.progress && (
            <span class="garage-meter" role="img" aria-label={`${next.progress[0]} of ${next.progress[1]}`}>
              <span style={{ transform: `scaleX(${(next.progress[0] / next.progress[1]).toFixed(3)})` }} />
            </span>
          )}
          <button
            type="button"
            class="garage-chip"
            onClick={() => {
              goTo(next.part.slot);
              pick(next.part, `Earn ${next.badge.name} to keep it: ${next.badge.how}.`);
            }}
          >
            Try it on
          </button>
        </section>
      )}

      {/* The parts for the slot you're on. Swipe sideways for the next slot. */}
      <div class="garage-tray" key={slot} data-slide={slide} onPointerDown={swipeStart} onPointerUp={swipeEnd} onPointerCancel={() => (swipe.current = null)}>
        <div class="garage-tray-head">
          <h2 class="garage-tray-title">
            {slotName} <span>{nowIn(slot)}</span>
          </h2>
          <p class="garage-have">
            {unlocked} of {options.length} {PLURALS[slot]} unlocked
          </p>
        </div>
        {slot === 'explosion' && (
          <button type="button" class="garage-chip garage-watch" onClick={() => setBoom((count) => count + 1)}>
            Watch it
          </button>
        )}
        {slot === 'paint2' && (
          <div class="garage-zones" role="group" aria-label="Where the accent goes">
            {ACCENT_ZONES.map((zone) => (
              <button key={zone.id} type="button" class="garage-zone" aria-pressed={mine.accents.includes(zone.id)} onClick={() => toggleZone(zone.id)}>
                {zone.name}
              </button>
            ))}
          </div>
        )}
        <ul class="garage-parts" aria-label={slotName}>
          {options.map(({ part, badge, locked, fresh }) => {
            const on = mine[part.slot as keyof CarParts] === part.id && !locked;
            const tried = trying?.part.id === part.id && trying.part.slot === part.slot;
            const tier = tierOf({ part, badge });
            const toward = locked && badge ? (progress[badge.id] ?? null) : null;
            const art =
              part.slot === 'paint' ? (
                <Swatch paint={part.id} />
              ) : part.slot === 'explosion' ? (
                <BurstIcon kind={part.id} />
              ) : part.slot === 'backdrop' ? (
                <span class="garage-part-backdrop backdrop" data-backdrop={backdropOf(part.id)}>
                  <BackdropArt kind={backdropOf(part.id)} />
                  <CarArt parts={mine} bare />
                </span>
              ) : (
                <CarArt parts={{ ...mine, [part.slot]: part.id }} rank={profile.data?.rank} bare={part.slot !== 'boost' && part.slot !== 'trail'} />
              );
            return (
              <li key={part.id}>
                <button
                  type="button"
                  class="garage-part"
                  data-locked={Boolean(locked)}
                  data-trying={tried}
                  data-fresh={fresh}
                  data-tier={tier}
                  aria-pressed={on}
                  aria-describedby={fresh ? 'garage-new-note' : undefined}
                  aria-label={locked ? `${part.name}, locked${badge ? `: earn ${badge.name}` : ''}` : part.name}
                  onClick={() => pick(part, locked)}
                >
                  <span class="garage-part-art">{art}</span>
                  <span class="garage-part-name">{part.name}</span>
                  {tier !== 'stock' && (
                    <span class="garage-tier" aria-hidden="true">
                      {TIER_NAMES[tier]}
                    </span>
                  )}
                  {locked && <span class="garage-lock">{badge ? badge.name : 'Locked'}</span>}
                  {toward && (
                    <span class="garage-meter garage-part-meter" aria-hidden="true">
                      <span style={{ transform: `scaleX(${(toward[0] / toward[1]).toFixed(3)})` }} />
                    </span>
                  )}
                  {fresh && (
                    <span class="garage-new" aria-hidden="true">
                      New
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
