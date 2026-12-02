/**
 * Surprise me (the commish's request, 2026-12-02): a car put together at
 * random from the parts you own, to try before you keep it. The roll comes
 * in as `random` (Math.random on a phone, a seeded one in tests).
 */
import { ACCENT_ZONES, type PartSlot } from '@tcl/engine';
import type { CarParts } from '../art/car/draw.ts';

const pick = <T>(list: readonly T[], random: () => number): T => list[Math.min(list.length - 1, Math.floor(random() * list.length))]!;

/** A car from the parts you own in each slot. An accent goes in one to three places, never in the main paint when there's another choice. */
export function surpriseCar(owned: Readonly<Record<PartSlot, readonly string[]>>, random: () => number): CarParts {
  const of = (slot: PartSlot) => pick(owned[slot], random);
  const paint = of('paint');
  const accents = owned.paint2.filter((id) => id !== paint);
  const paint2 = pick(accents.length ? accents : owned.paint2, random);
  const zones = [...ACCENT_ZONES.map((zone) => zone.id)].sort(() => random() - 0.5).slice(0, 1 + Math.floor(random() * 3));
  return {
    body: of('body'),
    paint,
    paint2,
    accents: paint2 === 'none' ? [] : zones,
    finish: of('finish'),
    decal: of('decal'),
    wheels: of('wheels'),
    boost: of('boost'),
    trail: of('trail'),
    explosion: of('explosion'),
    topper: of('topper'),
    backdrop: of('backdrop'),
  };
}
