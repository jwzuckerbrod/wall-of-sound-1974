import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { learn } from '../gestures';

interface OrbitLike {
  target: THREE.Vector3;
  enabled: boolean;
}

/** A finger has to travel this far before it counts as turning, so a tap doesn't. */
const TURN_PX = 24;
/** Two fingers have to part or close by this much to count as a pinch. */
const PINCH_PX = 24;

/** Notes the first time the visitor turns or zooms the model. Only what moved it counts: not while the camera is flying. */
export function GestureWatch() {
  const canvas = useThree((s) => s.gl.domElement);
  const controls = useThree((s) => s.controls) as OrbitLike | null;

  useEffect(() => {
    if (!controls) return;
    const fingers = new Map<number, { x: number; y: number }>();
    let from: { x: number; y: number } | null = null;
    let apart = 0;
    const spread = () => {
      const [a, b] = [...fingers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const down = (e: PointerEvent) => {
      if (e.target !== canvas || !controls.enabled || e.button !== 0) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      from = fingers.size === 1 ? { x: e.clientX, y: e.clientY } : null;
      if (fingers.size === 2) apart = spread();
    };
    const move = (e: PointerEvent) => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > TURN_PX) learn('turn');
      if (fingers.size === 2 && Math.abs(spread() - apart) > PINCH_PX) learn('zoom');
    };
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      from = null;
    };
    const wheel = (e: WheelEvent) => {
      if (e.target === canvas && controls.enabled) learn('zoom');
    };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    window.addEventListener('wheel', wheel, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
      window.removeEventListener('wheel', wheel, true);
    };
  }, [canvas, controls]);

  return null;
}

/** The sway: this far to each side, over this long, so the Wall's depth shows without the view wandering off. */
const SWAY_RAD = THREE.MathUtils.degToRad(7);
const SWAY_S = 7;
/** The camera counts as arrived once the controls have been free this long (a step's flight starts a moment after the step does). */
const SETTLE_S = 0.35;
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Once the camera has landed, rocks it gently around the Wall, so what looks like a picture shows itself to
 * be a model. Stops for good at the first touch, where it is. With prefers-reduced-motion it only reports arriving.
 */
export function Sway({ onArrive }: { onArrive: () => void }) {
  const camera = useThree((s) => s.camera);
  const canvas = useThree((s) => s.gl.domElement);
  const controls = useThree((s) => s.controls) as OrbitLike | null;
  const s = useRef({ free: 0, arrived: false, touched: false, t: 0, angle: 0 });

  useEffect(() => {
    s.current.touched = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const touch = (e: Event) => {
      if (e.target === canvas) s.current.touched = true;
    };
    window.addEventListener('pointerdown', touch, true);
    window.addEventListener('wheel', touch, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', touch, true);
      window.removeEventListener('wheel', touch, true);
    };
  }, [canvas]);

  useFrame((_, rawDt) => {
    if (!controls) return;
    const dt = Math.min(rawDt, 0.1);
    const w = s.current;
    if (!controls.enabled) {
      w.free = 0;
      return;
    }
    w.free += dt;
    if (w.free < SETTLE_S) return;
    if (!w.arrived) {
      w.arrived = true;
      onArrive();
    }
    if (w.touched) return;
    w.t += dt;
    // Grows over the first two seconds, so it starts from rest
    const angle = SWAY_RAD * THREE.MathUtils.smoothstep(w.t, 0, 2) * Math.sin((2 * Math.PI * w.t) / SWAY_S);
    const offset = camera.position.clone().sub(controls.target).applyAxisAngle(UP, angle - w.angle);
    w.angle = angle;
    camera.position.copy(controls.target).add(offset);
    camera.lookAt(controls.target);
  });

  return null;
}
