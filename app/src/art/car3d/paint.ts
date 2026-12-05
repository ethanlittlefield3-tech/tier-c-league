/**
 * The 3D car's paint: one material for the whole body, worked out on the car
 * itself rather than from pictures. Its color runs top to bottom like the
 * drawn car's gradient; the accent's places (lower body, roof, side stripes,
 * nose, tail) and the patterned paints (camo, galaxy, hazard…) are drawn by
 * where each point sits on the car. So nothing is loaded, and every paint and
 * accent the Garage has works on the 3D car the moment it's picked.
 */
import { Color, MeshPhysicalMaterial, MeshToonMaterial, Vector2, Vector3, Vector4, type Texture } from 'three';
import type { Look } from './look.ts';

/** Where the accent's places start, in the car's own space. */
export interface Zones {
  /** The car's lowest and highest points, for the gradient. */
  bottom: number;
  top: number;
  /** Under this height is the lower body; over it, the roof. */
  lowerY: number;
  roofY: number;
  /** Behind this is the tail; in front of it, the nose. */
  tailX: number;
  noseX: number;
  /** The two side stripes' heights and half their thickness. */
  stripes: [number, number, number];
  /** How far out the flat of each side starts, where the stripes go. */
  sideZ: number;
}

const DECLARATIONS = /* glsl */ `
varying vec3 vTclPos;
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBot; uniform float uHard;
uniform vec3 uATop; uniform vec3 uAMid; uniform vec3 uABot; uniform float uAHard;
uniform vec3 uGTop; uniform vec3 uGMid; uniform vec3 uGBot; uniform float uGold;
uniform vec4 uZones; uniform float uStripes; uniform float uPattern; uniform float uFlash;
uniform vec2 uBounds; uniform vec2 uZoneY; uniform vec2 uZoneX; uniform vec3 uStripe; uniform float uSideZ;

vec3 tclGrad(vec3 top, vec3 mid, vec3 bot, float hard, float t) {
  if (hard > 0.5) return t < 0.42 ? top : (t < 0.62 ? mid : bot);
  return t < 0.45 ? mix(top, mid, t / 0.45) : mix(mid, bot, (t - 0.45) / 0.55);
}
float tclHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float tclNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(tclHash(i), tclHash(i + vec3(1, 0, 0)), f.x), mix(tclHash(i + vec3(0, 1, 0)), tclHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(tclHash(i + vec3(0, 0, 1)), tclHash(i + vec3(1, 0, 1)), f.x), mix(tclHash(i + vec3(0, 1, 1)), tclHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
vec3 tclLinear(vec3 c) { return pow(c, vec3(2.2)); }
/** Spots on a grid: how far this point is from its cell's center, and the cell's own random number. */
vec2 tclSpot(vec3 p, float size) {
  vec3 cell = floor(p * size);
  return vec2(length(fract(p * size) - 0.5), tclHash(cell));
}
vec3 tclPattern(vec3 col, vec3 p, int kind) {
  if (kind == 1) { // galaxy: a pink haze and stars
    col = mix(col, tclLinear(vec3(1.0, 0.37, 0.78)), 0.3 * smoothstep(0.5, 0.85, tclNoise(p * 2.4)));
    vec2 s = tclSpot(p, 34.0);
    col = mix(col, vec3(1.0), step(0.975, s.y) * step(s.x, 0.4));
  } else if (kind == 2) { // clown: big dots in three colors
    vec2 s = tclSpot(p, 5.0);
    vec3 dot = s.y < 0.33 ? tclLinear(vec3(1.0, 0.25, 0.35)) : (s.y < 0.66 ? tclLinear(vec3(0.12, 0.55, 1.0)) : tclLinear(vec3(0.18, 0.82, 0.42)));
    col = mix(col, dot, step(s.x, 0.3));
  } else if (kind == 3) { // ice: frost and glints
    col = mix(col, vec3(1.0), 0.35 * tclNoise(p * 9.0));
    vec2 s = tclSpot(p, 22.0);
    col = mix(col, vec3(1.0), step(0.96, s.y) * step(s.x, 0.3));
  } else if (kind == 4) { // rust: patches eaten through
    float n = tclNoise(p * 3.0) + 0.5 * tclNoise(p * 8.0);
    col = mix(col, tclLinear(vec3(0.35, 0.16, 0.05)), smoothstep(0.92, 1.0, n));
    col = mix(col, tclLinear(vec3(0.91, 0.63, 0.38)), smoothstep(1.12, 1.16, n) * 0.6);
  } else if (kind == 5) { // camo: three blotches
    float a = tclNoise(p * 2.6 + 1.7);
    float b = tclNoise(p * 2.6 + 9.1);
    if (a > 0.62) col = tclLinear(vec3(0.23, 0.29, 0.14));
    else if (b > 0.6) col = tclLinear(vec3(0.54, 0.48, 0.29));
    else if (a < 0.3) col = tclLinear(vec3(0.16, 0.21, 0.09));
  } else if (kind == 6) { // pickle: bumps
    vec2 s = tclSpot(p, 9.0);
    col = mix(col, tclLinear(vec3(0.83, 0.96, 0.6)), step(s.x, 0.2));
  } else if (kind == 7) { // hazard: black and yellow stripes
    col = mix(col, tclLinear(vec3(0.08)), 0.92 * step(fract((p.x + p.y) * 2.6), 0.5));
  } else if (kind == 8) { // sunrise: the sun low on the front
    float d = distance(p.xy, vec2(uZoneX.y - 0.35, uZoneY.x + 0.05));
    col = mix(col, tclLinear(vec3(1.0, 0.95, 0.72)), 0.45 * smoothstep(0.55, 0.0, d));
  }
  return col;
}
`;

const COLOR = `
float tclT = clamp((uBounds.y - vTclPos.y) / (uBounds.y - uBounds.x), 0.0, 1.0);
vec3 tclCol = tclPattern(tclGrad(uTop, uMid, uBot, uHard, tclT), vTclPos, int(uPattern + 0.5));
bool tclAccent = (uZones.x > 0.5 && vTclPos.y < uZoneY.x) || (uZones.y > 0.5 && vTclPos.y > uZoneY.y)
  || (uZones.z > 0.5 && vTclPos.x > uZoneX.y) || (uZones.w > 0.5 && vTclPos.x < uZoneX.x)
  || (uStripes > 0.5 && abs(vTclPos.z) > uSideZ && (abs(vTclPos.y - uStripe.x) < uStripe.z || abs(vTclPos.y - uStripe.y) < uStripe.z));
if (tclAccent) tclCol = tclGrad(uATop, uAMid, uABot, uAHard, tclT);
// A thin pinstripe where the lower accent starts, as on the drawn car.
if (uZones.x > 0.5 && abs(vTclPos.y - uZoneY.x) < 0.008) tclCol = mix(tclCol, vec3(1.0), 0.8);
tclCol = mix(tclCol, tclGrad(uGTop, uGMid, uGBot, 0.0, tclT), uGold);
// The shine that sweeps across when the paint changes.
tclCol += vec3(0.7) * exp(-pow((vTclPos.x - uFlash) * 5.0, 2.0));
vec4 diffuseColor = vec4( tclCol * diffuse, opacity );
`;

export interface Paint {
  material: MeshPhysicalMaterial | MeshToonMaterial;
  /** Puts a look on the paint. */
  set(look: Look): void;
  /** Where the shine is: off the car is off. */
  flash(x: number): void;
}

/** The body's paint, for a car whose accent places are `zones`. */
export function makePaint(zones: Zones, toon: Texture | null = null): Paint {
  const uniforms = {
    uTop: { value: new Color() },
    uMid: { value: new Color() },
    uBot: { value: new Color() },
    uHard: { value: 0 },
    uATop: { value: new Color() },
    uAMid: { value: new Color() },
    uABot: { value: new Color() },
    uAHard: { value: 0 },
    uGTop: { value: new Color('#fff3b8') },
    uGMid: { value: new Color('#ffcf3f') },
    uGBot: { value: new Color('#b07d00') },
    uGold: { value: 0 },
    uZones: { value: new Vector4() },
    uStripes: { value: 0 },
    uPattern: { value: 0 },
    uFlash: { value: -10 },
    uBounds: { value: new Vector2(zones.bottom, zones.top) },
    uZoneY: { value: new Vector2(zones.lowerY, zones.roofY) },
    uZoneX: { value: new Vector2(zones.tailX, zones.noseX) },
    uStripe: { value: new Vector3(...zones.stripes) },
    uSideZ: { value: zones.sideZ },
  };
  const material = toon ? new MeshToonMaterial({ color: '#ffffff', gradientMap: toon }) : new MeshPhysicalMaterial({ color: '#ffffff', flatShading: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTclPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTclPos = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${DECLARATIONS}`).replace('vec4 diffuseColor = vec4( diffuse, opacity );', COLOR);
  };
  material.customProgramCacheKey = () => (toon ? 'tcl-paint-toon' : 'tcl-paint');
  return {
    material,
    set(look) {
      uniforms.uTop.value.set(look.paint.top);
      uniforms.uMid.value.set(look.paint.mid);
      uniforms.uBot.value.set(look.paint.bottom);
      uniforms.uHard.value = look.paint.hard ? 1 : 0;
      const accent = look.accent ?? look.paint;
      uniforms.uATop.value.set(accent.top);
      uniforms.uAMid.value.set(accent.mid);
      uniforms.uABot.value.set(accent.bottom);
      uniforms.uAHard.value = accent.hard ? 1 : 0;
      uniforms.uZones.value.set(Number(look.zones.lower), Number(look.zones.roof), Number(look.zones.nose), Number(look.zones.tail));
      uniforms.uStripes.value = Number(look.zones.stripes);
      uniforms.uPattern.value = look.pattern;
      uniforms.uGold.value = look.gold;
      if (material instanceof MeshPhysicalMaterial) {
        material.metalness = look.metalness;
        material.roughness = look.roughness;
        material.clearcoat = look.clearcoat;
        material.clearcoatRoughness = look.clearcoatRoughness;
        material.iridescence = look.iridescence;
      }
    },
    flash(x) {
      uniforms.uFlash.value = x;
    },
  };
}
