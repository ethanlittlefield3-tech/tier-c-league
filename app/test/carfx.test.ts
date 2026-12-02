import { describe, expect, it } from 'vitest';
import { LASTING, carEffects, motionOf } from '../src/today/carfx.ts';

const TODAY = '2027-01-06';

describe('Power-ups on the scoreboard cars', () => {
  it("Aerial, Full Boost and Rule One show on the car of whoever played them, on the day they're for", () => {
    const fx = carEffects({
      today: TODAY,
      mine: { kit: [{ item: 'aerial', date: TODAY }, { item: 'fullBoost', date: '2027-01-05' }], item: null },
      theirs: { kit: [{ item: 'ruleOne', date: TODAY }, { item: 'demolition', date: TODAY }], item: null },
    });
    expect(fx).toEqual({ mine: ['aerial'], theirs: ['ruleOne'] });
  });

  it("A Rumble item plays on the car it hits: Freeze frosts the other car, Punch, Boot, Tornado and Magnet hit it, Spike arms your own wheels, and Swap moves both", () => {
    const hit = (item: 'freeze' | 'punch' | 'boot' | 'tornado' | 'magnet' | 'spike' | 'swap') => carEffects({ today: TODAY, mine: { kit: [], item }, theirs: { kit: [], item: null } });
    expect(hit('freeze')).toEqual({ mine: [], theirs: ['frozen'] });
    expect(hit('punch')).toEqual({ mine: [], theirs: ['punched'] });
    expect(hit('boot')).toEqual({ mine: [], theirs: ['kicked'] });
    expect(hit('tornado')).toEqual({ mine: [], theirs: ['twister'] });
    expect(hit('magnet')).toEqual({ mine: [], theirs: ['pulled'] });
    expect(hit('spike')).toEqual({ mine: ['spikes'], theirs: [] });
    expect(hit('swap')).toEqual({ mine: ['swapped'], theirs: ['swapped'] });
  });

  it("Against The House there's no car to hit: only your own effects show", () => {
    expect(carEffects({ today: TODAY, mine: { kit: [{ item: 'aerial', date: TODAY }], item: 'freeze' }, theirs: null })).toEqual({ mine: ['aerial'], theirs: [] });
  });

  it('Shield, lift, glow, spikes and frost stay all day; the hits only play as they land', () => {
    expect([...LASTING].sort()).toEqual(['aerial', 'frozen', 'fullBoost', 'ruleOne', 'spikes']);
  });

  it('When several land at once, the car moves for the biggest hit; Aerial lifts it as well', () => {
    expect(motionOf(new Set(['fullBoost', 'punched']))).toBe('punched');
    expect(motionOf(new Set(['aerial']))).toBeNull();
    expect(motionOf(new Set(['fullBoost']))).toBe('fullBoost');
    expect(motionOf(new Set())).toBeNull();
  });
});
