/**
 * How the 3D car is painted (the commish's request, 2026-12-04): the same
 * paints, accents and finishes as the drawn car, worked out as plain numbers
 * for the 3D paint. Pure, so it is tested without a 3D library, and it reads
 * the paints from `draw.ts`, so there is one copy of every color.
 */
import { paintColors, type CarParts } from '../car/draw.ts';

/** A paint's colors from the top of the car to the bottom. */
export interface Gradient {
  top: string;
  mid: string;
  bottom: string;
  /** Sharp bands instead of a blend (the tricolor). */
  hard: boolean;
}

/** The paints that carry a pattern, by the number the 3D paint knows them by. */
export const PATTERNS: Record<string, number> = { galaxy: 1, clown: 2, ice: 3, rust: 4, camo: 5, pickle: 6, hazard: 7, sunrise: 8 };

export interface Look {
  paint: Gradient;
  pattern: number;
  /** The accent's colors, or null with no accent. */
  accent: Gradient | null;
  zones: { lower: boolean; roof: boolean; stripes: boolean; nose: boolean; tail: boolean };
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  /** A pearl's shift of color with the angle. */
  iridescence: number;
  /** How far the gold finish turns the paint to gold, 0 to 1. */
  gold: number;
}

const hex = (value: string) => parseInt(value.slice(1), 16);

/** Two colors mixed: `t` of the way from `a` to `b`. */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [hex(a), hex(b)];
  const channel = (shift: number) => Math.round(((x >> shift) & 255) * (1 - t) + ((y >> shift) & 255) * t);
  return `#${((channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).padStart(6, '0')}`;
}

/**
 * A paint's gradient. The drawn car runs its paint from light to dark; the
 * 3D car has light of its own, so a plain paint keeps only half of that, and
 * the special paints keep their whole blend.
 */
export function gradientOf(paint: string): Gradient {
  if (paint === 'tricolor') return { top: '#1f8bff', mid: '#ffffff', bottom: '#ff8a1e', hard: true };
  const colors = paintColors(paint);
  if (paint === 'sunrise' || paint === 'galaxy') return { top: colors.light, mid: colors.mid, bottom: colors.dark, hard: false };
  return { top: mix(colors.mid, colors.light, 0.5), mid: colors.mid, bottom: mix(colors.mid, colors.dark, 0.55), hard: false };
}

const FINISHES: Record<string, Pick<Look, 'metalness' | 'roughness' | 'clearcoat' | 'clearcoatRoughness' | 'iridescence' | 'gold'>> = {
  gloss: { metalness: 0.05, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0, gold: 0 },
  matte: { metalness: 0, roughness: 0.92, clearcoat: 0, clearcoatRoughness: 1, iridescence: 0, gold: 0 },
  metallic: { metalness: 0.6, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.15, iridescence: 0, gold: 0 },
  pearl: { metalness: 0.1, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.8, gold: 0 },
  gold: { metalness: 0.85, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.1, iridescence: 0, gold: 0.55 },
};

/** The whole look of a car's paint, from its parts. Unknown parts fall back like the drawn car's. */
export function lookOf(car: Pick<CarParts, 'paint' | 'paint2' | 'accents' | 'finish'>): Look {
  const finish = FINISHES[car.finish] ?? FINISHES.gloss!;
  const metal = car.paint === 'chrome' ? { metalness: 1, roughness: 0.08, clearcoat: 0, clearcoatRoughness: 1 } : car.paint === 'silver' ? { metalness: 0.8, roughness: 0.25 } : {};
  const accented = car.paint2 !== 'none' && car.accents.length > 0;
  const on = (zone: string) => accented && car.accents.includes(zone);
  return {
    paint: gradientOf(car.paint),
    pattern: PATTERNS[car.paint] ?? 0,
    accent: accented ? gradientOf(car.paint2) : null,
    zones: { lower: on('lower'), roof: on('roof'), stripes: on('stripes'), nose: on('nose'), tail: on('tail') },
    ...finish,
    ...metal,
  };
}
