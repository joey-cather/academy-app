import { expect, test } from 'vitest';
import { isPinching, projectHand } from './geometry';

test('mirrors landmarks and accounts for a cover-cropped camera frame', () => {
  expect(projectHand([{ x: 0.25, y: 0.5 }], 1280, 720, 960, 720)).toEqual([
    { x: 800, y: 360 },
  ]);
  const [portrait] = projectHand([{ x: 0.5, y: 0.25 }], 720, 1280, 960, 720);
  expect(portrait.x).toBe(480);
  expect(portrait.y).toBeCloseTo(-200 / 3);
});

test('uses different pinch and release thresholds to prevent flicker', () => {
  const points = Array.from({ length: 21 }, () => ({ x: 0, y: 0 }));
  points[17] = { x: 100, y: 0 };
  points[8] = { x: 25, y: 0 };
  expect(isPinching(points, false)).toBe(true);
  points[8] = { x: 35, y: 0 };
  expect(isPinching(points, false)).toBe(false);
  expect(isPinching(points, true)).toBe(true);
  points[8] = { x: 50, y: 0 };
  expect(isPinching(points, true)).toBe(false);
});
