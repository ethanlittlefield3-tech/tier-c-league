import { describe, expect, it } from 'vitest';
import { TRICKS, trickFor, tricksFor } from '../src/today/tricks.ts';

const days = Array.from({ length: 30 }, (_, index) => `2027-01-${String(index + 1).padStart(2, '0')}`);

describe('Car tricks on Game Day', () => {
  it('There are at least 20 tricks, each with its own name', () => {
    expect(TRICKS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(TRICKS.map((trick) => trick.id)).size).toBe(TRICKS.length);
    expect(new Set(TRICKS.map((trick) => trick.name)).size).toBe(TRICKS.length);
  });

  it("Each quarter of a day's dial gets a different trick: four goals' worth, no repeats", () => {
    for (const date of days) {
      const four = [1, 2, 3, 4].map((quarter) => trickFor('maya', date, quarter).id);
      expect(new Set(four).size).toBe(4);
    }
  });

  it('The same day plays the same tricks every time on every phone; another day, or another player, plays others', () => {
    expect(tricksFor('maya', '2027-01-04')).toEqual(tricksFor('maya', '2027-01-04'));
    const firsts = new Set(days.map((date) => trickFor('maya', date, 1).id));
    expect(firsts.size).toBeGreaterThan(10);
    const players = ['maya', 'sam', 'jo', 'riley', 'jordan', 'alex'];
    expect(new Set(players.map((player) => tricksFor(player, '2027-01-04').slice(0, 4).join())).size).toBeGreaterThan(1);
  });

  it('Over a month every trick comes up', () => {
    const seen = new Set(days.flatMap((date) => [1, 2, 3, 4].map((quarter) => trickFor('maya', date, quarter).id)));
    expect(seen.size).toBe(TRICKS.length);
  });

  it('A quarter past the fourth wraps round the day’s order rather than failing', () => {
    expect(trickFor('maya', '2027-01-04', 5).id).toBe(trickFor('maya', '2027-01-04', 1).id);
    expect(trickFor('maya', '2027-01-04', 0).id).toBe(trickFor('maya', '2027-01-04', 1).id);
  });
});
