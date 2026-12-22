import type { Point } from './landmarker';

export function projectHand(
  landmarks: Point[],
  sourceWidth: number,
  sourceHeight: number,
  width: number,
  height: number
) {
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const frameWidth = sourceWidth * scale;
  const frameHeight = sourceHeight * scale;

  return landmarks.map(({ x, y }) => ({
    x: (width - frameWidth) / 2 + (1 - x) * frameWidth,
    y: (height - frameHeight) / 2 + y * frameHeight,
  }));
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function isPinching(points: Point[], wasPinching: boolean) {
  const palm = Math.max(
    distance(points[5], points[17]),
    distance(points[0], points[9])
  );
  const threshold = wasPinching ? 0.42 : 0.29;
  return palm > 0 && distance(points[4], points[8]) / palm < threshold;
}
