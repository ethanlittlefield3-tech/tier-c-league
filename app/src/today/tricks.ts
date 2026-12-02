/**
 * Car tricks on Game Day (the commish's request, 2026-12-02): each time your
 * day's dial gains a quarter (a goal in, or screen time logged), your car on
 * the scoreboard does a trick. Each day has its own order, different for each
 * player, so no two days look the same. The order comes from the player and
 * the date, not the clock, so it is the same on every phone, and testable.
 * The moves themselves are CSS (scoreboard.css, `trick-*`).
 */

export const TRICKS = [
  { id: 'hop', name: 'Hop' },
  { id: 'backflip', name: 'Backflip' },
  { id: 'frontflip', name: 'Front flip' },
  { id: 'barrelRoll', name: 'Barrel roll' },
  { id: 'wheelie', name: 'Wheelie' },
  { id: 'noseStand', name: 'Nose stand' },
  { id: 'spinAround', name: 'Spin-around' },
  { id: 'dash', name: 'Dash' },
  { id: 'bounce', name: 'Bounce' },
  { id: 'rev', name: 'Rev' },
  { id: 'bunnyHops', name: 'Bunny hops' },
  { id: 'lowrider', name: 'Lowrider' },
  { id: 'doubleJump', name: 'Double jump' },
  { id: 'corkscrew', name: 'Corkscrew' },
  { id: 'moonwalk', name: 'Moonwalk' },
  { id: 'airSpin', name: 'Air spin' },
  { id: 'drift', name: 'Drift' },
  { id: 'rock', name: 'Rock and roll' },
  { id: 'pancake', name: 'Pancake' },
  { id: 'blink', name: 'Blink' },
  { id: 'hover', name: 'Hover' },
  { id: 'kickflip', name: 'Kickflip' },
  { id: 'jelly', name: 'Jelly' },
  { id: 'popUp', name: 'Pop-up' },
] as const;

export type Trick = (typeof TRICKS)[number];
export type TrickId = Trick['id'];

/** A 32-bit hash of a string (FNV-1a). */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

/** A small seeded random number source (mulberry32): the same seed gives the same numbers. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A player's tricks for a day, in the order the day plays them: every trick, shuffled. */
export function tricksFor(player: string, date: string): TrickId[] {
  const random = seeded(hash(`${player}|${date}`));
  const order: TrickId[] = TRICKS.map((trick) => trick.id);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [order[index], order[other]] = [order[other]!, order[index]!];
  }
  return order;
}

/** The trick for a day's `quarter`th quarter of the dial, 1 to 4. Anything else wraps round the day's first four. */
export function trickFor(player: string, date: string, quarter: number): Trick {
  const slot = (((Math.max(1, Math.round(quarter)) - 1) % 4) + 4) % 4;
  const id = tricksFor(player, date)[slot]!;
  return TRICKS.find((trick) => trick.id === id)!;
}
