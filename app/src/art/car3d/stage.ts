/**
 * The 3D Garage stage (the commish's request, 2026-12-04): the Dart on a
 * turntable, lit like a showroom, over the Garage's own backdrop. Drag across
 * to spin it, up and down to look from higher or lower; let go and it keeps
 * turning, then slows. A tap gives it a spin. Parts swap on live, with the
 * Garage's swap moves: wheels spin on, a topper drops on, a shine sweeps
 * across new paint. With Reduce Motion nothing moves on its own.
 *
 * This file and three.js load only when someone turns the 3D view on, as a
 * piece of their own, so the rest of the app never waits for them. Nothing
 * is fetched from anywhere: the car, its paint and the light are all code.
 */
import {
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CarParts } from '../car/draw.ts';
import { buildDart, WHEEL, ZONES } from './dart.ts';
import { lookOf } from './look.ts';
import { makePaint } from './paint.ts';
import { makeStyler, toonRamp, type Style } from './style.ts';
import { buildTopper } from './toppers.ts';
import { buildWheel } from './wheels.ts';

export interface Car3d {
  /** Shows the car with these parts; `swap` names the Garage's swap move to play, if any. */
  show(parts: CarParts, swap?: string): void;
  dispose(): void;
}

/** Where the camera looks, and how far up and down a drag can take it. */
const TARGET_Y = 0.85;
const PITCH = { low: 0.04, high: 0.62, start: 0.2 };
/** Radians a pixel of drag turns the car, and how fast it turns on its own. */
const TURN = 0.011;
const IDLE_SPIN = 0.32;
const IDLE_AFTER = 2500;

const ease = (t: number) => 1 - (1 - t) ** 3;
/** A drop that lands with a little bounce. */
const bounce = (t: number) => (t < 0.7 ? 1 - (t / 0.7) ** 2 : 0.08 * Math.sin(((t - 0.7) / 0.3) * Math.PI));

/** The turntable's top: the 2D Garage's ring of stripes, drawn once. */
function platformTexture(): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#0d1a3c';
  pen.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 30; i += 1) {
    const from = (i / 30) * Math.PI * 2;
    pen.beginPath();
    pen.moveTo(128, 128);
    pen.arc(128, 128, 128, from, from + (Math.PI * 2) / 90);
    pen.closePath();
    pen.fillStyle = 'rgba(159, 208, 255, 0.32)';
    pen.fill();
  }
  const fade = pen.createRadialGradient(128, 128, 20, 128, 128, 128);
  fade.addColorStop(0, 'rgba(13, 26, 60, 0.95)');
  fade.addColorStop(0.55, 'rgba(13, 26, 60, 0.35)');
  fade.addColorStop(1, 'rgba(13, 26, 60, 0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 256, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The soft shadow under the car. */
function shadowTexture(): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d')!;
  const shade = pen.createRadialGradient(64, 64, 6, 64, 64, 64);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  shade.addColorStop(0.6, 'rgba(0, 0, 0, 0.3)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  pen.fillStyle = shade;
  pen.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

/** Frees everything under `root` that the graphics card holds. */
function release(root: Object3D) {
  root.traverse((each) => {
    if (!(each instanceof Mesh)) return;
    each.geometry.dispose();
    const materials: Material[] = Array.isArray(each.material) ? each.material : [each.material];
    for (const material of materials) {
      for (const value of Object.values(material)) if (value && typeof value === 'object' && 'isTexture' in value) (value as Texture).dispose();
      material.dispose();
    }
  });
}

/**
 * Puts the 3D car into `host`, filling it. Throws when the phone can't draw
 * in 3D, so the Garage can stay 2D.
 */
export function mountCar3d(host: HTMLElement, first: CarParts, options: { still: boolean; style?: Style }): Car3d {
  const style = options.style ?? 'showroom';
  const ramp = style === 'toon' ? toonRamp() : null;
  const styler = makeStyler(style, ramp);
  const renderer = new WebGLRenderer({ antialias: style !== 'pixel', alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if (style === 'pixel') renderer.domElement.style.imageRendering = 'pixelated';
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  scene.environment = environment;
  scene.environmentIntensity = style === 'showroom' ? 1 : style === 'neon' ? 0.7 : 0.55;

  scene.add(new HemisphereLight('#cfe6ff', '#1a2238', style === 'neon' ? 0.5 : style === 'toon' ? 0.9 : 1.3));
  const key = new DirectionalLight('#ffffff', style === 'neon' ? 1.1 : style === 'toon' ? 2.6 : 2.1);
  key.position.set(3, 6, 5);
  const rim = new DirectionalLight('#6fb7ff', style === 'toon' ? 0.9 : 1.6);
  rim.position.set(-5, 3, -4);
  scene.add(key, rim);

  const camera = new PerspectiveCamera(30, 2, 0.1, 60);
  let distance = 6;

  // The turntable and the car on it turn together.
  const turntable = new Group();
  scene.add(turntable);
  const deck = new Mesh(new CylinderGeometry(3, 3.05, 0.1, 48), new MeshStandardMaterial({ color: '#0d1a3c', roughness: 0.5, metalness: 0.4 }));
  deck.position.y = -0.05;
  const top = new Mesh(new PlaneGeometry(6, 6), new MeshBasicMaterial({ map: platformTexture(), transparent: true, depthWrite: false }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.002;
  const glow = new Mesh(new TorusGeometry(3.02, 0.03, 6, 64), new MeshBasicMaterial({ color: '#1f8bff' }));
  glow.rotation.x = Math.PI / 2;
  glow.position.y = 0.0;
  const shadow = new Mesh(new PlaneGeometry(5.4, 2.6), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.006;
  turntable.add(deck, top, glow, shadow);

  const paint = makePaint(ZONES, ramp);
  const dart = buildDart(paint.material);
  styler.apply(dart.group, paint.material);
  turntable.add(dart.group);

  let parts: CarParts | null = null;
  let wheels: Object3D[] = [];
  let topper: Object3D | null = null;

  // What is moving: each runs from its start for its length, in milliseconds.
  let wheelSpin: number | null = null;
  let topperDrop: number | null = null;
  let shine: number | null = null;

  const putOnWheels = (kind: string) => {
    for (const wheel of wheels) {
      wheel.parent?.remove(wheel);
      release(wheel);
    }
    wheels = dart.mounts.map((mount) => {
      const wheel = buildWheel(kind, WHEEL.radius, WHEEL.width);
      styler.apply(wheel, paint.material);
      mount.add(wheel);
      return wheel;
    });
  };
  const putOnTopper = (kind: string) => {
    if (topper) {
      topper.parent?.remove(topper);
      release(topper);
    }
    topper = buildTopper(kind);
    if (topper) {
      styler.apply(topper, paint.material);
      dart.roof.add(topper);
    }
  };

  // Spinning by hand.
  let yaw = -0.5;
  let pitch = PITCH.start;
  let speed = 0;
  let held: { x: number; y: number; at: number; moved: number } | null = null;
  let lastTouch = options.still ? 0 : -Infinity;
  let dirty = true;

  const canvas = renderer.domElement;
  const grab = (event: PointerEvent) => {
    canvas.setPointerCapture?.(event.pointerId);
    held = { x: event.clientX, y: event.clientY, at: performance.now(), moved: 0 };
    speed = 0;
  };
  const drag = (event: PointerEvent) => {
    if (!held) return;
    const now = performance.now();
    const dx = event.clientX - held.x;
    const dy = event.clientY - held.y;
    yaw += dx * TURN;
    pitch = Math.min(PITCH.high, Math.max(PITCH.low, pitch + dy * 0.005));
    const seconds = Math.max(0.008, (now - held.at) / 1000);
    speed = speed * 0.5 + ((dx * TURN) / seconds) * 0.5;
    held = { x: event.clientX, y: event.clientY, at: now, moved: held.moved + Math.abs(dx) + Math.abs(dy) };
    dirty = true;
  };
  const letGo = () => {
    if (!held) return;
    // A tap, not a drag: give it a spin.
    if (held.moved < 6) speed = 5.5;
    else if (performance.now() - held.at > 80) speed = 0;
    held = null;
    lastTouch = performance.now();
  };
  canvas.addEventListener('pointerdown', grab);
  canvas.addEventListener('pointermove', drag);
  canvas.addEventListener('pointerup', letGo);
  canvas.addEventListener('pointercancel', letGo);

  // Arrow keys turn it a step; Enter or Space gives it a spin.
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      yaw += event.key === 'ArrowLeft' ? -0.4 : 0.4;
      lastTouch = performance.now();
      dirty = true;
      event.preventDefault();
    } else if (event.key === 'Enter' || event.key === ' ') {
      speed = 5.5;
      lastTouch = performance.now();
      event.preventDefault();
    }
  };
  host.addEventListener('keydown', onKey);

  const fit = () => {
    const width = host.clientWidth || 1;
    const height = host.clientHeight || 1;
    // The pixel style draws about 150 pixels across, whatever the phone.
    if (style === 'pixel') renderer.setPixelRatio(150 / width);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    styler.resize(camera.aspect);
    // Far enough back that the car fits from any side, topper and all.
    const half = Math.tan((camera.fov * Math.PI) / 360);
    distance = Math.max(1.8 / half, 3.5 / (half * camera.aspect));
    camera.updateProjectionMatrix();
    dirty = true;
  };
  const sizer = new ResizeObserver(fit);
  sizer.observe(host);
  fit();

  let before = performance.now();
  renderer.setAnimationLoop((now) => {
    const seconds = Math.min(0.05, (now - before) / 1000);
    before = now;
    let moving = false;

    if (!held) {
      const idle = options.still || now - lastTouch < IDLE_AFTER ? 0 : IDLE_SPIN;
      speed = idle + (speed - idle) * 0.12 ** seconds;
      if (Math.abs(speed) > 0.002) {
        yaw += speed * seconds;
        moving = true;
      }
    }
    turntable.rotation.y = yaw;
    camera.position.set(0, TARGET_Y + Math.sin(pitch) * distance, Math.cos(pitch) * distance);
    camera.lookAt(0, TARGET_Y, 0);

    if (wheelSpin !== null) {
      const t = Math.min(1, (now - wheelSpin) / 700);
      for (const wheel of wheels) wheel.rotation.z = -ease(t) * Math.PI * 4;
      if (t >= 1) wheelSpin = null;
      moving = true;
    }
    if (topperDrop !== null && topper) {
      const t = Math.min(1, (now - topperDrop) / 650);
      topper.position.y = bounce(t) * 1.1;
      if (t >= 1) topperDrop = null;
      moving = true;
    }
    if (shine !== null) {
      const t = Math.min(1, (now - shine) / 700);
      paint.flash(-3 + ease(t) * 6);
      if (t >= 1) {
        paint.flash(-10);
        shine = null;
      }
      moving = true;
    }
    if (topper && !options.still) {
      const spin = topper.getObjectByName('spin');
      if (spin) spin.rotation.y += seconds * 9;
      const float = topper.getObjectByName('float');
      if (float) {
        float.position.y = 0.42 + Math.sin(now / 500) * 0.04;
        float.rotation.y += seconds * 0.8;
      }
      if (spin || float) moving = true;
    }

    if (moving || dirty || held) renderer.render(scene, camera);
    dirty = false;
  });

  const car: Car3d = {
    show(next, swap) {
      const motion = !options.still;
      if (!parts || parts.wheels !== next.wheels) {
        putOnWheels(next.wheels);
        if (parts && motion && swap === 'wheels') wheelSpin = performance.now();
      }
      if (!parts || parts.topper !== next.topper) {
        putOnTopper(next.topper);
        if (parts && motion && swap === 'topper') topperDrop = performance.now();
      }
      const look = lookOf(next);
      if (style === 'showroom' && next.finish !== 'matte') {
        look.clearcoat = 1;
        look.clearcoatRoughness = 0.04;
        look.roughness = Math.min(look.roughness, 0.3);
      }
      paint.set(look);
      if (style === 'neon') {
        paint.material.color.set('#262c3c');
        styler.recolor(look.paint.mid, look.accent?.mid ?? '#5ff0ff');
      }
      if (parts && motion && swap === 'wipe') shine = performance.now();
      parts = next;
      host.dataset.wheels = next.wheels;
      host.dataset.topper = next.topper;
      host.dataset.paint = next.paint;
      dirty = true;
    },
    dispose() {
      renderer.setAnimationLoop(null);
      sizer.disconnect();
      host.removeEventListener('keydown', onKey);
      release(scene);
      environment.dispose();
      ramp?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
  car.show(first);
  return car;
}
