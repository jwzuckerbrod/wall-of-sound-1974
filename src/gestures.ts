import { useSyncExternalStore } from 'react';

/**
 * What this visitor has done with the model by hand, this visit: turned it, zoomed it. The story's
 * hands-on step and the explorer's hint read it, so neither teaches what someone already knows.
 * Written by scene/HandsOn.tsx.
 */
export type Gesture = 'turn' | 'zoom';
export type Learned = Readonly<Record<Gesture, boolean>>;

let learned: Learned = { turn: false, zoom: false };
const listeners = new Set<() => void>();

export function learn(g: Gesture): void {
  if (learned[g]) return;
  learned = { ...learned, [g]: true };
  listeners.forEach((f) => f());
}

export function useLearned(): Learned {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => learned,
  );
}
