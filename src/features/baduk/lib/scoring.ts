import { STONE, type BoardState } from 'jgoboard';

export const KOMI = 6.5;
export type Point = { x: number; y: number };
export type Score = {
  blackTerritory: number;
  whiteTerritory: number;
  neutral: number;
  blackPrisoners: number;
  whitePrisoners: number;
  black: number;
  white: number;
  winner: '흑' | '백';
  margin: number;
};

export function pointKey({ x, y }: Point) {
  return `${x},${y}`;
}

function neighbors({ x, y }: Point, width: number, height: number): Point[] {
  return [
    { x: x - 1, y },
    { x: x + 1, y },
    { x, y: y - 1 },
    { x, y: y + 1 },
  ].filter(
    (point) =>
      point.x >= 0 && point.x < width && point.y >= 0 && point.y < height
  );
}

export function stoneGroup(board: BoardState, start: Point): Point[] {
  const color = board.getStone(start);
  if (color === STONE.CLEAR) return [];
  const group: Point[] = [];
  const seen = new Set([pointKey(start)]);
  const queue = [start];

  for (const point of queue) {
    group.push(point);
    for (const next of neighbors(point, board.width, board.height)) {
      const key = pointKey(next);
      if (!seen.has(key) && board.getStone(next) === color) {
        seen.add(key);
        queue.push(next);
      }
    }
  }
  return group;
}

export function scoreBoard(
  board: BoardState,
  captures: { black: number; white: number },
  dead: ReadonlySet<string>
): Score {
  const stoneAt = (point: Point): number =>
    dead.has(pointKey(point)) ? STONE.CLEAR : board.getStone(point);
  const seen = new Set<string>();
  let blackTerritory = 0;
  let whiteTerritory = 0;
  let neutral = 0;
  let deadBlack = 0;
  let deadWhite = 0;

  for (let y = 0; y < board.height; y += 1) {
    for (let x = 0; x < board.width; x += 1) {
      const start = { x, y };
      const key = pointKey(start);
      if (dead.has(key)) {
        if (board.getStone(start) === STONE.BLACK) deadBlack += 1;
        if (board.getStone(start) === STONE.WHITE) deadWhite += 1;
      }
      if (stoneAt(start) !== STONE.CLEAR || seen.has(key)) continue;

      const region = [start];
      const borders = new Set<number>();
      seen.add(key);
      for (const point of region) {
        for (const next of neighbors(point, board.width, board.height)) {
          const stone = stoneAt(next);
          if (stone !== STONE.CLEAR) {
            borders.add(stone);
            continue;
          }
          const nextKey = pointKey(next);
          if (!seen.has(nextKey)) {
            seen.add(nextKey);
            region.push(next);
          }
        }
      }

      if (borders.size === 1 && borders.has(STONE.BLACK))
        blackTerritory += region.length;
      else if (borders.size === 1 && borders.has(STONE.WHITE))
        whiteTerritory += region.length;
      else neutral += region.length;
    }
  }

  const blackPrisoners = captures.black + deadWhite;
  const whitePrisoners = captures.white + deadBlack;
  const black = blackTerritory + blackPrisoners;
  const white = whiteTerritory + whitePrisoners + KOMI;
  return {
    blackTerritory,
    whiteTerritory,
    neutral,
    blackPrisoners,
    whitePrisoners,
    black,
    white,
    winner: black > white ? '흑' : '백',
    margin: Math.abs(black - white),
  };
}
