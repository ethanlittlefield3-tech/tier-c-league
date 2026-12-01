import { describe, expect, it } from 'vitest';
import { agoWords, jobHealth } from '../src/commish/jobs.ts';

const MIN = 60_000;
const NOW = Date.UTC(2027, 0, 13, 15);

describe('When the jobs last ran, in Commish tools', () => {
  it('Says how long ago, in plain words', () => {
    expect(agoWords(NOW - 20_000, NOW)).toBe('just now');
    expect(agoWords(NOW - 12 * MIN, NOW)).toBe('12 min ago');
    expect(agoWords(NOW - 125 * MIN, NOW)).toBe('2 h 5 min ago');
    expect(agoWords(NOW - 3 * 24 * 60 * MIN, NOW)).toBe('3 days ago');
  });

  it('The every-10-minutes alerts job is on time within half an hour, late within an hour and a half, and stalled after: GitHub often runs it late', () => {
    expect(jobHealth(NOW - 25 * MIN, 10, NOW)).toBe('ok');
    expect(jobHealth(NOW - 80 * MIN, 10, NOW)).toBe('late');
    expect(jobHealth(NOW - 100 * MIN, 10, NOW)).toBe('stalled');
  });

  it('An hourly job is on time within an hour and a half, late within three hours, and stalled after; one that never ran says so', () => {
    expect(jobHealth(NOW - 85 * MIN, 60, NOW)).toBe('ok');
    expect(jobHealth(NOW - 170 * MIN, 60, NOW)).toBe('late');
    expect(jobHealth(NOW - 200 * MIN, 60, NOW)).toBe('stalled');
    expect(jobHealth(null, 60, NOW)).toBe('never');
  });
});
