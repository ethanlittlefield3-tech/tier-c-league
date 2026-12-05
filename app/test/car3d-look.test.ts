import { describe, expect, it } from 'vitest';
import { BADGES, STARTER_PARTS } from '@tcl/engine';
import { STARTER_CAR, paintColors } from '../src/art/car/draw.ts';
import { PATTERNS, lookOf, mix } from '../src/art/car3d/look.ts';
import { buildTopper } from '../src/art/car3d/toppers.ts';
import { BUILT_WHEELS } from '../src/art/car3d/wheels.ts';

describe("The 3D car's paint (the commish's request, 2026-12-04)", () => {
  const catalog = [...STARTER_PARTS, ...BADGES.flatMap((badge) => badge.unlocks)];

  it("Every paint in the catalog paints the 3D car in the drawn car's own colors", () => {
    for (const part of catalog.filter((each) => each.slot === 'paint' && each.id !== 'tricolor')) {
      expect(lookOf({ ...STARTER_CAR, paint: part.id }).paint.mid).toBe(paintColors(part.id).mid);
    }
  });

  it('A plain paint runs lighter at the top and darker at the bottom, by half as much as the drawn car, which has no light of its own', () => {
    const red = paintColors('racingRed');
    expect(lookOf({ ...STARTER_CAR, paint: 'racingRed' }).paint).toEqual({ top: mix(red.mid, red.light, 0.5), mid: red.mid, bottom: mix(red.mid, red.dark, 0.55), hard: false });
  });

  it('The tricolor is three sharp bands; the patterned paints (camo, galaxy, hazard and the rest) each carry their own pattern', () => {
    expect(lookOf({ ...STARTER_CAR, paint: 'tricolor' }).paint).toMatchObject({ hard: true });
    for (const paint of ['galaxy', 'clown', 'ice', 'rust', 'camo', 'pickle', 'hazard', 'sunrise']) expect(lookOf({ ...STARTER_CAR, paint }).pattern).toBe(PATTERNS[paint]);
    expect(lookOf({ ...STARTER_CAR, paint: 'cobalt' }).pattern).toBe(0);
  });

  it('The accent goes only where it is placed, and nowhere with no accent paint', () => {
    const accented = lookOf({ ...STARTER_CAR, paint2: 'racingRed', accents: ['roof', 'stripes'] });
    expect(accented.accent?.mid).toBe(paintColors('racingRed').mid);
    expect(accented.zones).toEqual({ lower: false, roof: true, stripes: true, nose: false, tail: false });
    const none = lookOf({ ...STARTER_CAR, paint2: 'none', accents: ['roof'] });
    expect(none.accent).toBeNull();
    expect(Object.values(none.zones)).not.toContain(true);
  });

  it('Each finish changes how the paint takes the light: matte is rough, metallic and gold are metal, pearl shifts color, chrome is a mirror whatever the finish', () => {
    expect(lookOf({ ...STARTER_CAR, finish: 'matte' }).roughness).toBeGreaterThan(0.8);
    expect(lookOf({ ...STARTER_CAR, finish: 'metallic' }).metalness).toBeGreaterThan(0.5);
    expect(lookOf({ ...STARTER_CAR, finish: 'gold' })).toMatchObject({ gold: 0.55 });
    expect(lookOf({ ...STARTER_CAR, finish: 'pearl' }).iridescence).toBeGreaterThan(0);
    expect(lookOf({ ...STARTER_CAR, paint: 'chrome', finish: 'matte' })).toMatchObject({ metalness: 1, roughness: 0.08 });
    expect(lookOf({ ...STARTER_CAR, finish: 'unknown' })).toMatchObject(lookOf({ ...STARTER_CAR, finish: 'gloss' }));
  });

  it('Every set of wheels and every topper in the catalog is built in 3D', () => {
    for (const part of catalog.filter((each) => each.slot === 'wheels')) expect(BUILT_WHEELS).toContain(part.id);
    for (const part of catalog.filter((each) => each.slot === 'topper' && each.id !== 'none')) expect(buildTopper(part.id), part.id).not.toBeNull();
    expect(buildTopper('none')).toBeNull();
  });

  it('Two colors mix by the share asked for', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mix('#ff0000', '#0000ff', 0)).toBe('#ff0000');
    expect(mix('#ff0000', '#0000ff', 1)).toBe('#0000ff');
  });
});
