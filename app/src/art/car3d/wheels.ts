/**
 * The wheels in 3D, one for every set in the Garage, built from simple
 * shapes. Each wheel's axle runs along z, with its outer face toward +z.
 */
import { BoxGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Shape, ExtrudeGeometry, SphereGeometry, TorusGeometry, Vector2, type BufferGeometry, type Material } from 'three';

const look = (color: string, extra: Partial<{ roughness: number; metalness: number; emissive: string; emissiveIntensity: number; transparent: boolean; opacity: number }> = {}) =>
  new MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, flatShading: true, ...extra });

/** A piece along the axle: geometry built round y, turned to run along z. */
const onAxle = (geometry: BufferGeometry) => geometry.rotateX(Math.PI / 2);

function piece(geometry: BufferGeometry, material: Material, z = 0): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.z = z;
  return mesh;
}

/** A rubber tire with rounded shoulders, open in the middle for the rim. */
function tire(r: number, w: number, material: Material): Mesh {
  const profile = [
    [0.64, -w / 2],
    [0.9, -w / 2],
    [1, -w / 2 + 0.06],
    [1, w / 2 - 0.06],
    [0.9, w / 2],
    [0.64, w / 2],
  ].map(([x, y]) => new Vector2(x! * r, y!));
  return piece(onAxle(new LatheGeometry(profile, 18)), material);
}

/** `count` spokes from the hub out to the rim, on the wheel's face at `z`. */
function spokes(r: number, count: number, material: Material, z: number, width = 0.06): Group {
  const group = new Group();
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + 0.2;
    const spoke = new Mesh(new BoxGeometry(width, r * 0.46, 0.06), material);
    spoke.position.set(Math.cos(angle) * r * 0.38, Math.sin(angle) * r * 0.38, z);
    spoke.rotation.z = angle - Math.PI / 2;
    group.add(spoke);
  }
  return group;
}

/** The usual wheel: tire, a dished rim, a red brake caliper, spokes and a hub. */
function classic(r: number, w: number, colors: { rim: string; spoke: string; hub: string; spokes: number; metal?: boolean }): Group {
  const group = new Group();
  const face = w / 2;
  group.add(tire(r, w, look('#0c1122', { roughness: 0.92 })));
  const rim = look(colors.rim, colors.metal === false ? { roughness: 0.5 } : { metalness: 0.85, roughness: 0.28 });
  group.add(piece(onAxle(new CylinderGeometry(r * 0.64, r * 0.64, w * 0.7, 18)), rim, face - 0.1 - w * 0.35));
  group.add(piece(new TorusGeometry(r * 0.62, 0.025, 6, 20), rim, face - 0.04));
  const caliper = new Mesh(new TorusGeometry(r * 0.45, r * 0.08, 5, 6, 1.1), look('#e0242f', { roughness: 0.4 }));
  caliper.position.z = face - 0.085;
  caliper.rotation.z = 2.2;
  group.add(caliper);
  if (colors.spokes > 0) group.add(spokes(r, colors.spokes, look(colors.spoke, { metalness: 0.4, roughness: 0.4 }), face - 0.06));
  group.add(piece(onAxle(new CylinderGeometry(r * 0.2, r * 0.2, 0.07, 10)), look(colors.hub, { metalness: 0.6, roughness: 0.3 }), face - 0.03));
  return group;
}

/** A lightning bolt for the face of the Lightning wheels. */
function bolt(r: number): BufferGeometry {
  const s = r / 16.5;
  const shape = new Shape();
  const points: [number, number][] = [
    [1.5, 9],
    [-3.5, -1],
    [0, -1],
    [-1.5, -9],
    [4, 1.5],
    [0.5, 1.5],
  ];
  shape.moveTo(points[0]![0] * s, points[0]![1] * s);
  for (const [x, y] of points.slice(1)) shape.lineTo(x * s, y * s);
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false });
}

/** Every set of wheels built in 3D, so a test can hold it to the catalog. */
export const BUILT_WHEELS = ['stock', 'muscle', 'turf', 'frost', 'lightning', 'glazed', 'pepperoni', 'square', 'tpRoll', 'forceField'];

/** One wheel of a set: `kind` is the Garage's id for the set. */
export function buildWheel(kind: string, r: number, w: number): Group {
  const face = w / 2;
  switch (kind) {
    case 'muscle': {
      const group = classic(r, w, { rim: '#e9eef5', spoke: '#2a3350', hub: '#e9eef5', spokes: 6 });
      group.add(piece(new TorusGeometry(r * 0.8, 0.018, 6, 24), look('#e0242f'), face + 0.002));
      return group;
    }
    case 'turf': {
      const group = classic(r, w, { rim: '#2fa84a', spoke: '#145c27', hub: '#d9ff8a', spokes: 5, metal: false });
      const grass = look('#3fcf5a');
      for (let i = 0; i < 14; i += 1) {
        const angle = (i / 14) * Math.PI * 2;
        const blade = new Mesh(new CylinderGeometry(0, 0.025, 0.1, 4), grass);
        blade.position.set(Math.cos(angle) * r, Math.sin(angle) * r, ((i % 3) - 1) * w * 0.3);
        blade.rotation.z = angle - Math.PI / 2;
        group.add(blade);
      }
      return group;
    }
    case 'frost': {
      const group = classic(r, w, { rim: '#d4f1ff', spoke: '#4aa6e0', hub: '#ffffff', spokes: 6 });
      const ice = look('#ffffff', { emissive: '#bfe6ff', emissiveIntensity: 0.6 });
      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2 + 0.72;
        const glint = new Mesh(new SphereGeometry(0.022, 6, 4), ice);
        glint.position.set(Math.cos(angle) * r * 0.42, Math.sin(angle) * r * 0.42, face - 0.02);
        group.add(glint);
      }
      return group;
    }
    case 'lightning': {
      const group = classic(r, w, { rim: '#2a3350', spoke: '#2a3350', hub: '#2a3350', spokes: 0 });
      group.add(piece(bolt(r), look('#ffd21f', { emissive: '#ffb300', emissiveIntensity: 0.5 }), face - 0.06));
      return group;
    }
    // The joke wheels (ruling R23).
    case 'glazed': {
      const group = new Group();
      group.add(new Mesh(new TorusGeometry(r * 0.64, r * 0.36, 10, 20), look('#d9a066', { roughness: 0.8 })));
      const icing = new Mesh(new TorusGeometry(r * 0.64, r * 0.34, 10, 20), look('#ff8ac8', { roughness: 0.35 }));
      icing.scale.z = 0.6;
      icing.position.z = r * 0.12;
      group.add(icing);
      const colors = ['#ffd21f', '#1f8bff', '#ffffff', '#2fd06a'];
      for (let i = 0; i < 14; i += 1) {
        const angle = (i / 14) * Math.PI * 2 + 0.3;
        const at = r * (0.5 + ((i * 7) % 5) * 0.06);
        const sprinkle = new Mesh(new BoxGeometry(0.06, 0.016, 0.016), look(colors[i % 4]!));
        sprinkle.position.set(Math.cos(angle) * at, Math.sin(angle) * at, r * 0.3);
        sprinkle.rotation.z = i * 0.9;
        group.add(sprinkle);
      }
      return group;
    }
    case 'pepperoni': {
      const group = new Group();
      group.add(piece(onAxle(new CylinderGeometry(r, r, w, 20)), look('#d9a066', { roughness: 0.85 })));
      group.add(piece(onAxle(new CylinderGeometry(r * 0.82, r * 0.82, 0.02, 20)), look('#ffd56b', { roughness: 0.6 }), face + 0.005));
      const meat = look('#c4232c', { roughness: 0.5 });
      for (const [angle, at] of [
        [0, 0],
        [0.3, 0.48],
        [1.55, 0.5],
        [2.8, 0.46],
        [4.1, 0.5],
        [5.3, 0.47],
      ] as const) {
        const slice = new Mesh(onAxle(new CylinderGeometry(r * 0.15, r * 0.15, 0.02, 10)), meat);
        slice.position.set(Math.cos(angle) * r * at, Math.sin(angle) * r * at, face + 0.016);
        group.add(slice);
      }
      return group;
    }
    case 'square': {
      const group = new Group();
      group.add(new Mesh(new BoxGeometry(r * 2, r * 2, w), look('#0c1122', { roughness: 0.9 })));
      group.add(piece(new BoxGeometry(r * 1.1, r * 1.1, 0.03), look('#c9d3e3', { metalness: 0.85, roughness: 0.28 }), face + 0.005));
      group.add(piece(onAxle(new CylinderGeometry(r * 0.2, r * 0.2, 0.05, 4)), look('#ffcf3f', { metalness: 0.6, roughness: 0.3 }), face + 0.03));
      return group;
    }
    case 'tpRoll': {
      const group = new Group();
      group.add(piece(onAxle(new CylinderGeometry(r, r, w, 20)), look('#f4f6fa', { roughness: 0.95 })));
      group.add(piece(onAxle(new CylinderGeometry(r * 0.32, r * 0.32, w + 0.02, 14)), look('#c98a3a', { roughness: 0.9 })));
      group.add(piece(onAxle(new CylinderGeometry(r * 0.2, r * 0.2, w + 0.04, 12)), look('#070b18')));
      const flap = new Mesh(new BoxGeometry(0.012, r * 0.9, w * 0.96), look('#f4f6fa', { roughness: 0.95 }));
      flap.position.set(r + 0.004, -r * 0.45, 0);
      group.add(flap);
      return group;
    }
    case 'forceField': {
      const group = classic(r, w, { rim: '#0b2240', spoke: '#0b2240', hub: '#0b2240', spokes: 0 });
      const glow = look('#5ff0ff', { emissive: '#5ff0ff', emissiveIntensity: 1.6 });
      group.add(piece(onAxle(new CylinderGeometry(r * 0.3, r * 0.3, 0.04, 6)), glow, face - 0.02));
      group.add(piece(new TorusGeometry(r * 0.62, 0.02, 6, 20), glow, face - 0.035));
      group.add(piece(new TorusGeometry(r + 0.08, 0.018, 6, 28), look('#5ff0ff', { emissive: '#5ff0ff', emissiveIntensity: 1.2, transparent: true, opacity: 0.6 }), face));
      return group;
    }
    default:
      return classic(r, w, { rim: '#c9d3e3', spoke: '#2a3350', hub: '#ffcf3f', spokes: 5 });
  }
}
