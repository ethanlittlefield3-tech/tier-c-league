/**
 * Power-ups on Game Day's scoreboard cars (the commish's request,
 * 2026-12-02): what shows on each car today, from the power-ups played for
 * today and Rumble's items. Only what Game Day already shows: a sealed
 * Demolition or a Boot's goal never appears here. The art and the moves are
 * in Scoreboard.tsx and scoreboard.css.
 */
import type { RumbleItem } from '@tcl/engine';

export type CarFx = 'aerial' | 'fullBoost' | 'ruleOne' | 'spikes' | 'frozen' | 'punched' | 'kicked' | 'twister' | 'pulled' | 'swapped';

/** Effects that stay on the car all day; the rest only play as they land. */
export const LASTING: ReadonlySet<CarFx> = new Set<CarFx>(['aerial', 'fullBoost', 'ruleOne', 'spikes', 'frozen']);

const OWN: Readonly<Record<string, CarFx>> = { aerial: 'aerial', fullBoost: 'fullBoost', ruleOne: 'ruleOne' };

/** What a Rumble item does to the other car, or to its own. */
const ITEM: Record<RumbleItem, { on: 'self' | 'other' | 'both'; fx: CarFx }> = {
  freeze: { on: 'other', fx: 'frozen' },
  punch: { on: 'other', fx: 'punched' },
  boot: { on: 'other', fx: 'kicked' },
  tornado: { on: 'other', fx: 'twister' },
  magnet: { on: 'other', fx: 'pulled' },
  spike: { on: 'self', fx: 'spikes' },
  swap: { on: 'both', fx: 'swapped' },
};

interface Side {
  kit: readonly { item?: string; date?: string }[];
  item: RumbleItem | null;
}

/** Each car's effects today. `theirs` is null against The House, which has no car to hit. */
export function carEffects(input: { today: string; mine: Side; theirs: Side | null }): { mine: CarFx[]; theirs: CarFx[] } {
  const mine = new Set<CarFx>();
  const theirs = new Set<CarFx>();
  const own = (side: Side, into: Set<CarFx>) => {
    for (const play of side.kit) if (play.date === input.today && play.item && OWN[play.item]) into.add(OWN[play.item]!);
  };
  const item = (side: Side, self: Set<CarFx>, other: Set<CarFx> | null) => {
    if (!side.item) return;
    const what = ITEM[side.item];
    if (what.on !== 'other') self.add(what.fx);
    if (what.on !== 'self' && other) other.add(what.fx);
  };
  own(input.mine, mine);
  item(input.mine, mine, input.theirs ? theirs : null);
  if (input.theirs) {
    own(input.theirs, theirs);
    item(input.theirs, theirs, mine);
  }
  // Swap moves both cars; against The House there's no one to swap with.
  if (!input.theirs) mine.delete('swapped');
  return { mine: [...mine], theirs: [...theirs] };
}

/** The motion a car makes as effects land: the biggest hit first. Aerial lifts it on a layer of its own. */
const MOTIONS: CarFx[] = ['punched', 'kicked', 'twister', 'pulled', 'swapped', 'frozen', 'fullBoost', 'ruleOne', 'spikes'];

export function motionOf(arriving: ReadonlySet<CarFx>): CarFx | null {
  return MOTIONS.find((fx) => arriving.has(fx)) ?? null;
}
