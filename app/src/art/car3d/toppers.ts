/**
 * The toppers in 3D, one for every topper in the Garage, built from simple
 * shapes and standing on the roof at y = 0. Some move on their own (the
 * propeller turns, the aura ring floats): those parts are named `spin` and
 * `float`, and the stage moves them.
 */
import {
  BoxGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
  type Material,
} from 'three';

const look = (color: string, extra: Partial<{ roughness: number; metalness: number; emissive: string; emissiveIntensity: number; side: typeof DoubleSide; vertexColors: boolean }> = {}) =>
  new MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, flatShading: true, ...extra });

function at(geometry: BufferGeometry, material: Material, x: number, y: number, z = 0): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  return mesh;
}

/** A cone's radius at `height` up a cone of `radius` and `tall`. */
const coneAt = (radius: number, tall: number, height: number) => radius * (1 - height / tall);

/** A ring flat round a cone, as a stripe painted on it. */
function band(radius: number, y: number, material: Material): Mesh {
  const ring = at(new TorusGeometry(radius, 0.022, 5, 18), material, 0, y);
  ring.rotation.x = Math.PI / 2;
  return ring;
}

/** A canopy in alternating colors, one per panel. */
function canopy(radius: number, tall: number, panels: number, colors: [string, string]): Mesh {
  const geometry = new ConeGeometry(radius, tall, panels, 1, true).toNonIndexed();
  const shade = [colors[0], colors[1]].map((hex) => [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255]);
  const count = geometry.getAttribute('position').count;
  const values: number[] = [];
  for (let i = 0; i < count; i += 1) values.push(...shade[Math.floor(i / 3) % 2]!.map((c) => c ** 2.2));
  geometry.setAttribute('color', new Float32BufferAttribute(values, 3));
  return new Mesh(geometry, look('#ffffff', { side: DoubleSide, vertexColors: true, roughness: 0.7 }));
}

/** One topper: `kind` is the Garage's id for it. `null` for none. */
export function buildTopper(kind: string): Group | null {
  const group = new Group();
  switch (kind) {
    case 'partyHat': {
      const stripe = look('#ffe27a');
      group.add(at(new ConeGeometry(0.22, 0.6, 12), look('#ff3fa4', { roughness: 0.45 }), 0, 0.3));
      group.add(band(coneAt(0.22, 0.6, 0.18) + 0.004, 0.18, stripe), band(coneAt(0.22, 0.6, 0.36) + 0.004, 0.36, stripe));
      group.add(at(new SphereGeometry(0.075, 8, 6), stripe, 0, 0.62));
      return group;
    }
    case 'broom': {
      const handle = at(new CylinderGeometry(0.025, 0.025, 1.0, 6), look('#a86a2a'), -0.1, 0.16);
      handle.rotation.z = -1.27;
      const bristles = at(new ConeGeometry(0.15, 0.32, 8), look('#e8c15a', { roughness: 0.9 }), 0.52, 0.34);
      bristles.rotation.z = -1.27 + Math.PI;
      group.add(handle, bristles);
      return group;
    }
    case 'megaphone': {
      const horn = at(new CylinderGeometry(0.06, 0.2, 0.42, 12, 1, true), look('#e9eef5', { side: DoubleSide, roughness: 0.4 }), 0.05, 0.3);
      horn.rotation.z = -1.3;
      group.add(horn);
      group.add(at(new BoxGeometry(0.1, 0.14, 0.08), look('#ff8a1e'), -0.2, 0.22));
      group.add(at(new CylinderGeometry(0.025, 0.025, 0.2, 6), look('#26304d'), -0.05, 0.1));
      return group;
    }
    case 'crystalBall': {
      group.add(at(new CylinderGeometry(0.12, 0.17, 0.12, 10), look('#ffcf3f', { metalness: 0.9, roughness: 0.25 }), 0, 0.06));
      const ball = at(new SphereGeometry(0.25, 16, 12), new MeshPhysicalMaterial({ color: '#9a6bff', roughness: 0.04, clearcoat: 1, emissive: '#4a22b0', emissiveIntensity: 0.6 }), 0, 0.37);
      group.add(ball);
      group.add(at(new SphereGeometry(0.08, 8, 6), look('#e6d6ff', { emissive: '#c9a6ff', emissiveIntensity: 1.4 }), 0, 0.37));
      return group;
    }
    case 'trophy': {
      const gold = look('#ffcf3f', { metalness: 1, roughness: 0.25 });
      const profile = [
        [0.001, 0],
        [0.15, 0],
        [0.15, 0.04],
        [0.05, 0.07],
        [0.04, 0.22],
        [0.08, 0.27],
        [0.21, 0.34],
        [0.23, 0.58],
        [0.21, 0.58],
        [0.19, 0.38],
        [0.001, 0.32],
      ].map(([x, y]) => new Vector2(x!, y!));
      group.add(new Mesh(new LatheGeometry(profile, 14), gold));
      for (const side of [-1, 1]) {
        const handle = at(new TorusGeometry(0.09, 0.025, 5, 10, Math.PI), gold, side * 0.22, 0.46);
        handle.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        group.add(handle);
      }
      return group;
    }
    // The joke toppers (ruling R23).
    case 'clogBuster': {
      group.add(at(new SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), look('#e0242f', { roughness: 0.35 }), 0, 0));
      group.add(at(new CylinderGeometry(0.035, 0.035, 0.62, 8), look('#c98a3a', { roughness: 0.8 }), 0, 0.5));
      return group;
    }
    case 'roadCone': {
      const orange = look('#ff7a12', { roughness: 0.5 });
      const white = look('#ffffff', { roughness: 0.4 });
      group.add(at(new BoxGeometry(0.42, 0.04, 0.42), orange, 0, 0.02));
      group.add(at(new CylinderGeometry(0.03, 0.16, 0.58, 12), orange, 0, 0.33));
      const tall = 0.58;
      const ring = (from: number, to: number) => at(new CylinderGeometry(0.03 + (0.13 * (tall - to)) / tall + 0.004, 0.03 + (0.13 * (tall - from)) / tall + 0.004, to - from, 12, 1, true), white, 0, 0.04 + (from + to) / 2);
      group.add(ring(0.16, 0.24), ring(0.34, 0.42));
      return group;
    }
    case 'rubberChicken': {
      const yellow = look('#ffd21f', { roughness: 0.4 });
      const body = at(new SphereGeometry(0.16, 12, 8), yellow, -0.08, 0.13);
      body.scale.set(1.9, 1, 1);
      const neck = at(new CylinderGeometry(0.05, 0.065, 0.36, 8), yellow, 0.2, 0.32);
      neck.rotation.z = -0.35;
      group.add(body, neck);
      group.add(at(new SphereGeometry(0.085, 10, 8), yellow, 0.27, 0.5));
      const beak = at(new ConeGeometry(0.035, 0.1, 6), look('#ff7a12'), 0.38, 0.5);
      beak.rotation.z = -Math.PI / 2;
      group.add(beak);
      const red = look('#e0242f');
      for (const [x, y] of [
        [0.22, 0.6],
        [0.27, 0.62],
        [0.32, 0.6],
      ] as const)
        group.add(at(new SphereGeometry(0.03, 6, 4), red, x, y));
      for (const z of [-0.07, 0.07]) group.add(at(new SphereGeometry(0.016, 6, 4), look('#070b18'), 0.32, 0.53, z));
      return group;
    }
    case 'brainrotBeanie': {
      const cap = at(new SphereGeometry(0.27, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), look('#e0242f', { roughness: 0.85 }), 0, 0);
      cap.scale.y = 0.85;
      const rim = at(new TorusGeometry(0.27, 0.035, 6, 20), look('#ffd21f', { roughness: 0.8 }), 0, 0.03);
      rim.rotation.x = Math.PI / 2;
      const stripe = at(new TorusGeometry(0.262, 0.022, 5, 16, Math.PI), look('#1f8bff', { roughness: 0.8 }), 0, 0);
      stripe.scale.y = 0.85;
      group.add(cap, rim, stripe);
      group.add(at(new CylinderGeometry(0.014, 0.014, 0.14, 6), look('#070b18'), 0, 0.28));
      const spin = new Group();
      spin.name = 'spin';
      spin.position.y = 0.35;
      const blade = look('#2fd06a', { roughness: 0.4 });
      for (const angle of [0, Math.PI / 2]) {
        const piece = new Mesh(new BoxGeometry(0.5, 0.012, 0.07), blade);
        piece.rotation.y = angle;
        spin.add(piece);
      }
      group.add(spin);
      return group;
    }
    case 'auraRing': {
      const float = new Group();
      float.name = 'float';
      float.position.y = 0.42;
      const ring = new Mesh(new TorusGeometry(0.34, 0.04, 8, 32), look('#ffcf3f', { metalness: 0.6, roughness: 0.25, emissive: '#ffcf3f', emissiveIntensity: 0.9 }));
      ring.rotation.x = Math.PI / 2;
      float.add(ring);
      const spark = look('#fff3a0', { emissive: '#fff3a0', emissiveIntensity: 1.5 });
      float.add(at(new OctahedronGeometry(0.05), spark, -0.48, 0.12), at(new OctahedronGeometry(0.04), spark, 0.46, 0.2, 0.1));
      group.add(float);
      return group;
    }
    case 'dunceCap': {
      group.add(at(new ConeGeometry(0.22, 0.78, 14), look('#f4f6fa', { roughness: 0.7 }), 0, 0.39));
      group.add(band(coneAt(0.22, 0.78, 0.06) + 0.004, 0.06, look('#26304d')));
      return group;
    }
    case 'whistle': {
      const metal = look('#e9eef5', { metalness: 0.9, roughness: 0.22 });
      const barrel = at(new CylinderGeometry(0.13, 0.13, 0.16, 14), metal, 0, 0.17);
      barrel.rotation.x = Math.PI / 2;
      group.add(barrel, at(new BoxGeometry(0.26, 0.1, 0.13), metal, 0.16, 0.24));
      const cord = at(new TorusGeometry(0.17, 0.015, 5, 16), look('#ff3f5a'), -0.16, 0.18);
      cord.rotation.y = Math.PI / 2;
      group.add(cord);
      return group;
    }
    // The holiday parts (ruling R63).
    case 'cactus': {
      const green = look('#3fa34d', { roughness: 0.7 });
      group.add(at(new CylinderGeometry(0.17, 0.13, 0.18, 10), look('#c8643a', { roughness: 0.8 }), 0, 0.09));
      group.add(at(new CylinderGeometry(0.19, 0.19, 0.04, 10), look('#c8643a', { roughness: 0.8 }), 0, 0.19));
      group.add(at(new CapsuleGeometry(0.085, 0.42, 4, 10), green, 0, 0.45));
      const arm = (side: number, y: number, up: number) => {
        const out = at(new CapsuleGeometry(0.05, 0.1, 3, 8), green, side * 0.14, y);
        out.rotation.z = Math.PI / 2;
        group.add(out, at(new CapsuleGeometry(0.05, up, 3, 8), green, side * 0.2, y + up / 2));
      };
      arm(-1, 0.42, 0.14);
      arm(1, 0.52, 0.12);
      const spine = look('#f4f6fa');
      for (let i = 0; i < 8; i += 1) {
        const angle = i * 2.4;
        group.add(at(new BoxGeometry(0.03, 0.008, 0.008), spine, Math.cos(angle) * 0.09, 0.3 + i * 0.055, Math.sin(angle) * 0.09));
      }
      return group;
    }
    case 'beachUmbrella': {
      const pole = at(new CylinderGeometry(0.02, 0.02, 0.9, 6), look('#e8dcc0'), 0, 0.45);
      const shade = canopy(0.55, 0.22, 10, ['#ff5a66', '#fff6e0']);
      shade.position.y = 0.9;
      group.add(pole, shade, at(new SphereGeometry(0.035, 6, 4), look('#ffe27a'), 0, 1.02));
      return group;
    }
    default:
      return null;
  }
}
