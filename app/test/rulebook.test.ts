import { describe, expect, it } from 'vitest';
import { RULEBOOK } from '../src/rules/rulebook.ts';
import { searchRules } from '../src/screens/Rulebook.tsx';

describe('The rulebook in Profile', () => {
  it('Is the rules the tests prove, for players: no ruling numbers, nothing about how the app is built', () => {
    expect(RULEBOOK.length).toBeGreaterThan(40);
    const text = JSON.stringify(RULEBOOK);
    expect(text).not.toMatch(/ruling R\d+/);
    expect(text).not.toMatch(/Document IDs|security rules read/);
  });

  it('Search finds the rules holding every word, any case; a topic named by the search shows whole', () => {
    const found = searchRules('REST day');
    expect(found.some((group) => group.title === 'Rest day')).toBe(true);
    for (const group of found) if (!group.title.toLowerCase().includes('rest day')) for (const rule of group.rules) expect(rule.toLowerCase()).toMatch(/rest/);
    expect(searchRules('zzz nothing like this')).toEqual([]);
    expect(searchRules('').length).toBe(RULEBOOK.length);
  });
});
