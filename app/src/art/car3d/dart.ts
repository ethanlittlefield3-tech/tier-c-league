/**
 * The Dart in 3D (the commish's request, 2026-12-04): built in code from the
 * drawn Dart's own side view, so the two always match. The side view is
 * pushed out into a body with rounded edges; the cabin is narrower and leans
 * in toward the roof; then glass, lights, the rear wing and the trim go on.
 * Low-poly and chunky on purpose: a toy, in the app's own style. Every piece
 * is original.
 *
 * The car's space: x runs from the tail to the nose, y up from the ground,
 * z out of the side you see first. One unit is 40 of the drawing's.
 */
import { BoxGeometry, BufferGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Shape, type Material } from 'three';
import type { Zones } from './paint.ts';

const SCALE = 1 / 40;
/** The drawing's x and y in the car's space. */
export const X = (x: number) => (x - 95) * SCALE;
export const Y = (y: number) => (76.5 - y) * SCALE;

/** Half the body's width, and the cabin's at its base. */
const HALF = 0.98;
const CABIN = 0.82;
/** How much narrower the cabin is at the roof than at its base. */
const LEAN = 0.24;
const CABIN_BASE = 30;
const ROOF = 5;

export const WHEEL = {
  radius: 16.5 * SCALE,
  width: 0.34,
  /** The wheels' centers, from the drawn Dart. */
  at: [
    [X(42), Y(60)],
    [X(148), Y(60)],
  ] as [number, number][],
  /** How far out each wheel sits: its outer face just proud of the body. */
  z: HALF - 0.17 + 0.03,
};

/** Where a topper sits: the middle of the roof. */
export const ROOF_AT = { x: X(116), y: Y(5.4) };

/** The accent's places on the Dart, matching the drawn car's (ruling R22). */
export const ZONES: Zones = {
  bottom: Y(58),
  top: Y(5),
  lowerY: Y(40.7),
  roofY: Y(33),
  tailX: X(49.6),
  noseX: X(144.4),
  stripes: [Y(34.6), Y(39.4), 0.04],
  sideZ: HALF - 0.04,
};

/** The cabin narrows evenly from its base to the roof, so its sides stay flat. */
const lean = (y: number) => 1 - LEAN * Math.min(1, Math.max(0, (y - Y(CABIN_BASE)) / (Y(ROOF) - Y(CABIN_BASE))));

/** A path in the drawing's own coordinates, onto a shape in the car's. */
function draw(shape: Shape) {
  const pen = {
    move: (x: number, y: number) => (shape.moveTo(X(x), Y(y)), pen),
    line: (x: number, y: number) => (shape.lineTo(X(x), Y(y)), pen),
    curve: (cx: number, cy: number, x: number, y: number) => (shape.quadraticCurveTo(X(cx), Y(cy), X(x), Y(y)), pen),
    /** A wheel arch cut up into the bottom edge, which runs along `edge`. */
    arch: (cx: number, cy: number, r: number, edge: number) => {
      const lift = Math.asin((cy - edge) / r);
      shape.absarc(X(cx), Y(cy), r * SCALE, lift, Math.PI - lift, false);
      return pen;
    },
  };
  return pen;
}

/** A side view pushed out to `half` each way, with its edges rounded off by `round`. */
function slab(shape: Shape, half: number, round: number, curveSegments = 8): ExtrudeGeometry {
  const depth = 2 * (half - round);
  const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: 3, curveSegments });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

/** Narrows a piece toward the roof, the way the cabin leans in. */
function leanIn(geometry: BufferGeometry): BufferGeometry {
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i += 1) position.setZ(i, position.getZ(i) * lean(position.getY(i)));
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

/** The lower body: nose to tail, with the wheel arches cut in. */
function lowerBody(): ExtrudeGeometry {
  const shape = new Shape();
  draw(shape).move(6, 50).line(10, 36).curve(13, 29.5, 24, 28).line(62, 26.5).line(158, 28).line(172, 31).curve(181, 33, 183, 41).line(184, 50).curve(184, 58, 176, 58).arch(148, 60, 20, 58).arch(42, 60, 20, 58).line(14, 58).curve(6, 58, 6, 50);
  return slab(shape, HALF, 0.1);
}

/** The cabin: its base sits down inside the body, so there's no seam. */
function cabin(): BufferGeometry {
  const shape = new Shape();
  draw(shape).move(58, CABIN_BASE).line(62, 24).line(92, 8).curve(97, ROOF, 104, ROOF).line(132, 6).curve(142, 7, 147, 13).line(158, 27).line(163, CABIN_BASE).line(58, CABIN_BASE);
  return leanIn(slab(shape, CABIN, 0.12, 6));
}

/** The side windows, laid on the cabin's flat sides. */
function sideGlass(side: 1 | -1): BufferGeometry {
  const shape = new Shape();
  draw(shape).move(96, 11.5).line(130, 10.5).curve(138.5, 10.5, 142.5, 16).line(149.5, 25).line(89, 25).line(96, 11.5);
  const geometry = new ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false, curveSegments: 6 });
  geometry.translate(0, 0, CABIN + 0.002);
  if (side < 0) geometry.scale(1, 1, -1);
  return leanIn(geometry);
}

/**
 * A window on one of the cabin's slopes (the windshield, the rear glass),
 * from `a` up to `b` in the drawing's coordinates, lifted just off the slope.
 */
function slopeGlass(a: [number, number], b: [number, number]): BufferGeometry {
  const [ax, ay, bx, by] = [X(a[0]), Y(a[1]), X(b[0]), Y(b[1])];
  // Out from the slope: the side of it away from the middle of the cabin.
  let [nx, ny] = [by - ay, -(bx - ax)];
  const length = Math.hypot(nx, ny);
  [nx, ny] = [nx / length, ny / length];
  if (nx * ((ax + bx) / 2 - X(110)) + ny * ((ay + by) / 2 - Y(18)) < 0) [nx, ny] = [-nx, -ny];
  const lift = 0.012;
  const flat = CABIN - 0.12;
  const corner = (x: number, y: number, side: number) => [x + nx * lift, y + ny * lift, side * flat * lean(y) * 0.9];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([...corner(ax, ay, -1), ...corner(ax, ay, 1), ...corner(bx, by, 1), ...corner(ax, ay, -1), ...corner(bx, by, 1), ...corner(bx, by, -1)], 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A box between two points of the drawing, `thick` across, at `z`. */
function strut(from: [number, number], to: [number, number], thick: number, depth: number, z: number, material: Material): Mesh {
  const [ax, ay, bx, by] = [X(from[0]), Y(from[1]), X(to[0]), Y(to[1])];
  const mesh = new Mesh(new BoxGeometry(thick, Math.hypot(bx - ax, by - ay), depth), material);
  mesh.position.set((ax + bx) / 2, (ay + by) / 2, z);
  mesh.rotation.z = -Math.atan2(bx - ax, by - ay);
  return mesh;
}

/** The rear wing, on two struts. */
function wing(trim: Material): Group {
  const group = new Group();
  const shape = new Shape();
  draw(shape).move(-2, 9.5).line(34, 7.5).line(35.5, 11).line(0, 13.5).line(-2, 9.5);
  const blade = new Mesh(slab(shape, 0.86, 0.02, 2), trim);
  group.add(blade);
  for (const z of [-0.45, 0.45]) {
    group.add(strut([14, 28.5], [11, 12], 0.05, 0.04, z, trim));
    group.add(strut([26, 27.5], [24, 11], 0.04, 0.04, z, trim));
  }
  for (const z of [-0.86, 0.86]) {
    const plate = new Mesh(new BoxGeometry(0.6, 0.2, 0.025), trim);
    plate.position.set(X(17), Y(10.5), z);
    plate.rotation.z = -0.05;
    group.add(plate);
  }
  return group;
}

export interface Dart {
  group: Group;
  /** Where the wheels go: their mounts, empty until wheels are put on. */
  mounts: Group[];
  /** Where a topper goes. */
  roof: Group;
}

/** The Dart, painted with `paint`. Everything but the paint is its own. */
export function buildDart(paint: Material): Dart {
  const group = new Group();
  const trim = new MeshStandardMaterial({ color: '#2e3a5c', roughness: 0.55, metalness: 0.3, flatShading: true });
  const ink = new MeshStandardMaterial({ color: '#070b18', roughness: 0.9, flatShading: true });
  const chrome = new MeshStandardMaterial({ color: '#dfe6f0', roughness: 0.15, metalness: 1, flatShading: true });
  const glass = new MeshPhysicalMaterial({ color: '#0b1630', roughness: 0.06, metalness: 0.1, clearcoat: 1, side: DoubleSide, flatShading: true });
  const head = new MeshStandardMaterial({ color: '#fff6d8', emissive: '#fff2c4', emissiveIntensity: 1.2, flatShading: true });
  const tail = new MeshStandardMaterial({ color: '#ff3f4f', emissive: '#ff2a3a', emissiveIntensity: 0.9, flatShading: true });

  group.add(new Mesh(lowerBody(), paint));
  group.add(new Mesh(cabin(), paint));
  group.add(new Mesh(sideGlass(1), glass), new Mesh(sideGlass(-1), glass));
  group.add(new Mesh(slopeGlass([156, 25], [148.6, 14.6]), glass));
  group.add(new Mesh(slopeGlass([64.5, 22.4], [89.5, 9.4]), glass));

  // The dark inside of the wheel arches.
  const under = new Mesh(new BoxGeometry(X(176) - X(14), Y(36) - Y(62), 1.2), ink);
  under.position.set((X(176) + X(14)) / 2, (Y(36) + Y(62)) / 2, 0);
  group.add(under);

  // Headlights and the grille on the nose.
  for (const z of [-0.6, 0.6]) {
    const light = new Mesh(new BoxGeometry(0.05, 0.08, 0.28), head);
    light.position.set(X(184), Y(43), z);
    group.add(light);
  }
  const grille = new Mesh(new BoxGeometry(0.04, 0.12, 0.6), ink);
  grille.position.set(X(184), Y(47.5), 0);
  const bar = new Mesh(new BoxGeometry(0.05, 0.022, 0.62), chrome);
  bar.position.set(X(184), Y(45), 0);
  group.add(grille, bar);

  // Tail lights on the sloped tail, and twin exhausts under them.
  const slope = Math.atan2(4, 14);
  for (const z of [-0.62, 0.62]) {
    const light = new Mesh(new BoxGeometry(0.05, 0.1, 0.3), tail);
    light.position.set(X(8.57) - 0.012, Y(41), z);
    light.rotation.z = -slope;
    group.add(light);
  }
  for (const z of [-0.4, 0.4]) {
    const pipe = new Mesh(new CylinderGeometry(0.055, 0.06, 0.2, 10), chrome);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(X(6.6) - 0.04, Y(48), z);
    const bore = new Mesh(new CylinderGeometry(0.035, 0.035, 0.21, 10), ink);
    bore.rotation.z = Math.PI / 2;
    bore.position.copy(pipe.position);
    group.add(pipe, bore);
  }

  // Door seams, a handle and a mirror on each side.
  for (const side of [-1, 1]) {
    for (const [x, tilt] of [
      [90.7, 0.07],
      [55.9, 0.07],
    ] as const) {
      const seam = new Mesh(new BoxGeometry(0.014, Y(29) - Y(49), 0.006), ink);
      seam.position.set(X(x) - 0.02, (Y(29) + Y(49)) / 2, side * HALF);
      seam.rotation.z = tilt;
      group.add(seam);
    }
    const handle = new Mesh(new BoxGeometry(0.16, 0.035, 0.02), chrome);
    handle.position.set(X(84), Y(35.5), side * HALF);
    const stalk = new Mesh(new BoxGeometry(0.05, 0.03, 0.14), trim);
    stalk.position.set(X(146), Y(26), side * (CABIN * lean(Y(26)) + 0.05));
    const mirror = new Mesh(new BoxGeometry(0.1, 0.09, 0.13), paint);
    mirror.position.set(X(146), Y(26) + 0.02, side * (CABIN * lean(Y(26)) + 0.15));
    group.add(handle, stalk, mirror);
  }

  group.add(wing(trim));

  const mounts = WHEEL.at.flatMap(([x, y]) =>
    [1, -1].map((side) => {
      const mount = new Group();
      mount.position.set(x, y, side * WHEEL.z);
      if (side < 0) mount.rotation.y = Math.PI;
      group.add(mount);
      return mount;
    }),
  );
  const roof = new Group();
  roof.position.set(ROOF_AT.x, ROOF_AT.y, 0);
  group.add(roof);
  return { group, mounts, roof };
}
