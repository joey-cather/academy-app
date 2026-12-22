import { useCallback, useEffect, useRef, useState } from 'react';
import { startingLocation, walkStep, type Direction } from './floorPlan';

export type Movement = readonly [dx: number, dy: number];

function facing(dx: number, dy: number): Direction {
  return Math.abs(dx) > Math.abs(dy)
    ? dx > 0
      ? 'east'
      : 'west'
    : dy > 0
      ? 'south'
      : 'north';
}

export function useGalleryWalk() {
  const current = useRef(startingLocation);
  const frame = useRef<number | null>(null);
  const held = useRef(new Map<string, Movement>());
  const [location, setLocation] = useState(startingLocation);
  const awaitingRelease = useRef(false);
  const [direction, setDirection] = useState<Direction>('north');
  const [walking, setWalking] = useState(false);

  const getLocation = useCallback(() => current.current, []);

  const cancelFrame = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);

  useEffect(() => cancelFrame, [cancelFrame]);

  const stop = useCallback(() => {
    held.current.clear();
    awaitingRelease.current = false;
    cancelFrame();
    setWalking(false);
  }, [cancelFrame]);

  const release = useCallback(
    (id: string) => {
      if (!held.current.delete(id) || held.current.size) return;
      awaitingRelease.current = false;
      cancelFrame();
      setWalking(false);
    },
    [cancelFrame]
  );

  const move = useCallback((dx: number, dy: number) => {
    if (!dx && !dy) {
      setWalking(false);
      return;
    }
    const previous = current.current;
    const next = walkStep(previous, dx, dy);
    setDirection(facing(dx, dy));
    if (next === previous) {
      setWalking(false);
      return;
    }

    current.current = next;
    setLocation(next);
    const changedSpace = next.exhibition !== previous.exhibition;
    awaitingRelease.current = changedSpace;
    if (changedSpace)
      setDirection(
        next.exhibition || next.position.y > 320 ? 'north' : 'south'
      );
    setWalking(!changedSpace);
  }, []);

  const press = useCallback(
    (id: string, movement: Movement) => {
      if (held.current.has(id) || awaitingRelease.current) return;
      held.current.set(id, movement);
      if (frame.current !== null) return;

      move(movement[0] * 12, movement[1] * 12);
      if (awaitingRelease.current) return;
      let previousTime = performance.now();

      function tick(now: number) {
        const seconds = Math.min(
          0.04,
          Math.max(0, (now - previousTime) / 1000)
        );
        previousTime = now;
        let dx = 0;
        let dy = 0;
        for (const [x, y] of held.current.values()) {
          dx += x;
          dy += y;
        }
        const scale = (245 * seconds) / (Math.hypot(dx, dy) || 1);
        if (seconds) move(dx * scale, dy * scale);
        frame.current = awaitingRelease.current
          ? null
          : requestAnimationFrame(tick);
      }

      frame.current = requestAnimationFrame(tick);
    },
    [move]
  );

  return { getLocation, location, direction, walking, press, release, stop };
}
