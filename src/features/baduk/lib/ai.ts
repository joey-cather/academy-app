import { STONE, type GameState } from 'jgoboard';
import { pointKey, stoneGroup, type Point } from './scoring';

function neighbors({ x, y }: Point, size: number): Point[] {
  return [
    { x: x - 1, y },
    { x: x + 1, y },
    { x, y: y - 1 },
    { x, y: y + 1 },
  ].filter(
    (point) => point.x >= 0 && point.x < size && point.y >= 0 && point.y < size
  );
}

/** Plays one legal white move. Returns the vertex, or null after passing. */
export function playAiMove(
  game: GameState,
  random = Math.random
): string | null {
  const board = game.board;
  const size = board.width as number;
  const candidates: { point: Point; value: number }[] = [];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const point = { x, y };
      if (board.getStone(point) !== STONE.CLEAR) continue;

      let value = random() * 2;
      let capture = 0;
      let save = 0;
      const adjacent = neighbors(point, size);
      const examined = new Set<string>();

      for (const neighbor of adjacent) {
        const color = board.getStone(neighbor);
        if (color === STONE.CLEAR) continue;
        const key = pointKey(neighbor);
        if (examined.has(key)) continue;
        const group = stoneGroup(board, neighbor);
        group.forEach((stone) => examined.add(pointKey(stone)));
        const liberties = new Set<string>();
        for (const stone of group) {
          for (const next of neighbors(stone, size)) {
            if (board.getStone(next) === STONE.CLEAR)
              liberties.add(pointKey(next));
          }
        }
        if (liberties.size === 1 && liberties.has(pointKey(point))) {
          if (color === STONE.BLACK) capture += group.length;
          else save += group.length;
        }
      }

      value += capture * 100 + save * 45;
      value +=
        adjacent.filter((neighbor) => board.getStone(neighbor) === STONE.BLACK)
          .length * 5;
      value +=
        adjacent.filter((neighbor) => board.getStone(neighbor) === STONE.WHITE)
          .length * 2;
      const center = (size - 1) / 2;
      value += Math.max(
        0,
        size / 2 - (Math.abs(x - center) + Math.abs(y - center)) / 2
      );
      if (
        adjacent.length > 0 &&
        adjacent.every(
          (neighbor) => board.getStone(neighbor) === STONE.WHITE
        ) &&
        capture === 0
      )
        value -= 100;
      candidates.push({ point, value });
    }
  }

  candidates.sort((a, b) => b.value - a.value);
  for (const candidate of candidates) {
    const result = game.play(candidate.point);
    if (result.ok && 'vertex' in result) return result.vertex;
  }
  game.pass();
  return null;
}
