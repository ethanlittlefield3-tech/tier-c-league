/**
 * Art style samples for the 3D car (the commish picks one). Each style is a
 * pass over the built car: the parts are the same, only how they're drawn
 * changes.
 *   showroom: smooth and glossy, like a die-cast model under lights.
 *   toon:  flat bands of light with a dark ink outline, like the drawn car.
 *   neon:  a dark body traced in glowing lines.
 *   pixel: the faceted car drawn in big pixels, like an old console.
 */
import { AdditiveBlending, BackSide, Color, DataTexture, EdgesGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, MeshToonMaterial, NearestFilter, RedFormat, Vector2, type BufferGeometry, type Material, type Object3D } from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export type Style = 'showroom' | 'toon' | 'neon' | 'pixel';
export const STYLES: readonly Style[] = ['showroom', 'toon', 'neon', 'pixel'];

/** Three steps of light for the toon style: shade, mid, lit. */
export function toonRamp(): DataTexture {
  const ramp = new DataTexture(new Uint8Array([96, 178, 255]), 3, 1, RedFormat);
  ramp.minFilter = NearestFilter;
  ramp.magFilter = NearestFilter;
  ramp.needsUpdate = true;
  return ramp;
}

const INK = '#050914';

export interface Styler {
  /** Draws everything under `root` in the style. Call again for each new part. */
  apply(root: Object3D, paint: Material): void;
  /** The screen's shape changed (the ink keeps the same thickness on screen). */
  resize(aspect: number): void;
  /** The neon lines take the paint's colors. */
  recolor(body: string, parts: string): void;
}

const big = (geometry: BufferGeometry, size: number) => {
  geometry.computeBoundingSphere();
  return (geometry.boundingSphere?.radius ?? 0) > size;
};

function smooth(mesh: Mesh, angle: number) {
  const before = mesh.geometry;
  const after = toCreasedNormals(before, angle);
  if (after !== before) before.dispose();
  mesh.geometry = after;
}

export function makeStyler(style: Style, ramp: DataTexture | null): Styler {
  const ink = { value: new Vector2(1, 0.016) };
  const inkMaterial = new MeshBasicMaterial({ color: INK, side: BackSide });
  inkMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uInk = ink;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uInk;').replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 tclTip = projectionMatrix * modelViewMatrix * vec4(transformed + normal * 0.02, 1.0);
      vec2 tclDir = (tclTip.xy / tclTip.w - gl_Position.xy / gl_Position.w) * vec2(uInk.x, 1.0);
      if (length(tclDir) > 1e-7) {
        tclDir = normalize(tclDir) * uInk.y;
        gl_Position.xy += vec2(tclDir.x / uInk.x, tclDir.y) * gl_Position.w;
      }`,
    );
  };
  inkMaterial.customProgramCacheKey = () => 'tcl-ink';

  const swapped = new Map<Material, Material>();
  const bodyLines: LineMaterial[] = [];
  const partLines: LineMaterial[] = [];
  let colors = { body: '#5fd0ff', parts: '#5ff0ff' };

  const toToon = (material: Material): Material => {
    if (!(material instanceof MeshStandardMaterial) || material instanceof MeshToonMaterial) return material;
    let toon = swapped.get(material);
    if (!toon) {
      const metal = material.metalness > 0.7;
      toon = new MeshToonMaterial({
        color: metal ? new Color(material.color).lerp(new Color('#ffffff'), 0.25) : material.color,
        emissive: material.emissive,
        emissiveIntensity: material.emissiveIntensity,
        transparent: material.transparent,
        opacity: material.opacity,
        side: material.side,
        gradientMap: ramp,
      });
      swapped.set(material, toon);
    }
    return toon;
  };

  const lines = (mesh: Mesh, body: boolean) => {
    const edges = new EdgesGeometry(mesh.geometry, body ? 32 : 40);
    const color = body ? colors.body : colors.parts;
    for (const [width, opacity] of [
      [8, 0.32],
      [2.6, 1],
    ] as const) {
      const material = new LineMaterial({ color, linewidth: width, transparent: true, opacity, depthWrite: opacity === 1, blending: opacity === 1 ? undefined : AdditiveBlending });
      const line = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(edges), material);
      line.userData.styled = true;
      mesh.add(line);
      (body ? bodyLines : partLines).push(material);
    }
    edges.dispose();
  };

  return {
    apply(root, paint) {
      const meshes: Mesh[] = [];
      root.traverse((each) => {
        if (each instanceof Mesh && !each.userData.styled) meshes.push(each);
      });
      for (const mesh of meshes) {
        mesh.userData.styled = true;
        const material = mesh.material as Material;
        if (style === 'showroom') {
          smooth(mesh, 0.62);
          if ('flatShading' in material) {
            (material as MeshStandardMaterial).flatShading = false;
            material.needsUpdate = true;
          }
        } else if (style === 'toon') {
          smooth(mesh, 0.75);
          mesh.material = material === paint ? paint : toToon(material);
          (mesh.material as Material).needsUpdate = true;
          const isInk = material instanceof MeshStandardMaterial && material.color.getHexString() === INK.slice(1);
          if (!material.transparent && !isInk && big(mesh.geometry, 0.022)) {
            const outline = new Mesh(hullOf(mesh.geometry), inkMaterial);
            outline.userData.styled = true;
            mesh.add(outline);
          }
        } else if (style === 'neon') {
          if (material instanceof MeshStandardMaterial && material !== paint && material.emissiveIntensity < 0.3) {
            material.color.multiplyScalar(0.22);
            material.metalness = Math.min(material.metalness, 0.5);
          }
          if (!material.transparent && big(mesh.geometry, 0.03)) lines(mesh, material === paint);
        }
      }
    },
    resize(aspect) {
      ink.value.x = aspect;
    },
    recolor(bodyPaint, partsPaint) {
      const body = glowOf(bodyPaint);
      const parts = glowOf(partsPaint);
      colors = { body, parts };
      for (const material of bodyLines) material.color.set(body);
      for (const material of partLines) material.color.set(parts);
    },
  };
}

/** The outline's shell: the piece's own shape with its points welded, so pushing them out leaves no gaps at the corners. */
function hullOf(source: BufferGeometry): BufferGeometry {
  const bare = source.clone();
  for (const name of Object.keys(bare.attributes)) if (name !== 'position') bare.deleteAttribute(name);
  const welded = mergeVertices(bare, 1e-3);
  bare.dispose();
  welded.computeVertexNormals();
  return welded;
}

/** A paint as a neon tube: as bright as it can be while keeping its color. */
function glowOf(paint: string): string {
  const color = new Color(paint);
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  return '#' + color.setHSL(hsl.h, hsl.s < 0.15 ? hsl.s : Math.max(hsl.s, 0.85), Math.max(hsl.l, 0.62)).getHexString();
}
