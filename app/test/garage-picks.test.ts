import { describe, expect, it } from 'vitest';
import { ACCENT_ZONES, BADGES, STARTER_PARTS, RANK_DECAL } from '@tcl/engine';
import { TIER_NAMES, tierOf, tierOfBadge } from '../src/garage/rarity.ts';
import { surpriseCar } from '../src/garage/surprise.ts';
import { nextUnlock } from '../src/garage/next.ts';

/** A seeded stand-in for Math.random, so a test always gets the same rolls. */
const rolls = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
};

describe('Rarity tiers in the Garage', () => {
  it('Every badge has a tier; the starter kit is Stock', () => {
    for (const badge of BADGES) expect(Object.keys(TIER_NAMES)).toContain(tierOfBadge(badge.id));
    for (const part of STARTER_PARTS) expect(tierOf({ part, badge: null })).toBe('stock');
  });

  it("The hardest badges' parts are Mythic, a single good day's are Street; your rank emblem is Pro and a season's decal Elite", () => {
    expect(tierOfBadge('century')).toBe('mythic');
    expect(tierOfBadge('champion')).toBe('mythic');
    expect(tierOfBadge('touchGrass')).toBe('street');
    expect(tierOf({ part: RANK_DECAL, badge: null })).toBe('pro');
    expect(tierOf({ part: { slot: 'decal', id: 'season-s1-2027', name: 'Season 1 decal' }, badge: null })).toBe('elite');
  });
});

describe('Surprise me', () => {
  const owned = {
    body: ['brick', 'dart'],
    paint: ['cobalt', 'lime'],
    paint2: ['none', 'cobalt'],
    finish: ['gloss'],
    decal: ['none', 'flame'],
    wheels: ['stock'],
    boost: ['team'],
    trail: ['stream'],
    explosion: ['stock'],
    topper: ['none'],
    backdrop: ['garage'],
  };

  it('Builds a car only from parts you own, a different one each roll', () => {
    const cars = [1, 2, 3, 4, 5].map((seed) => surpriseCar(owned, rolls(seed)));
    for (const car of cars) {
      for (const [slot, ids] of Object.entries(owned)) expect(ids).toContain((car as unknown as Record<string, string>)[slot]);
    }
    expect(new Set(cars.map((car) => JSON.stringify(car))).size).toBeGreaterThan(1);
  });

  it("An accent goes somewhere: at least one place, and only real places; no accent, no places", () => {
    for (let seed = 1; seed < 30; seed += 1) {
      const car = surpriseCar(owned, rolls(seed));
      if (car.paint2 === 'none') expect(car.accents).toEqual([]);
      else {
        expect(car.accents.length).toBeGreaterThan(0);
        for (const zone of car.accents) expect(ACCENT_ZONES.map((each) => each.id)).toContain(zone);
      }
    }
  });

  it('Never puts the accent in the paint you already have, when there is another', () => {
    for (let seed = 1; seed < 30; seed += 1) {
      const car = surpriseCar({ ...owned, paint: ['cobalt'], paint2: ['none', 'cobalt', 'lime'] }, rolls(seed));
      expect(car.paint2).not.toBe('cobalt');
    }
  });
});

describe('Next unlock', () => {
  it('Picks the badge you are closest to, by share of the way there, and its first part', () => {
    const next = nextUnlock({ earned: {}, progress: { gymRat: [3, 6], ironStreak: [20, 30], trashTalker: [5, 50] } });
    expect(next?.badge.id).toBe('ironStreak');
    expect(next?.part.name).toBe('Gold boost trail');
    expect(next?.progress).toEqual([20, 30]);
  });

  it("Skips badges you have; with no progress yet, it's the first badge you don't have, with none to show", () => {
    expect(nextUnlock({ earned: { ironStreak: {} }, progress: { ironStreak: [30, 30], gymRat: [1, 6] } })?.badge.id).toBe('gymRat');
    expect(nextUnlock({ earned: { hatTrick: {} }, progress: {} })).toMatchObject({ badge: { id: 'perfectWeek' }, progress: null });
  });
});
