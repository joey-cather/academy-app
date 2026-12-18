import { expect, it } from 'vitest';
import { createPuzzle } from './puzzle';

function expectValidPuzzle(givens: number[], solution: number[]) {
  expect(givens).toHaveLength(81);
  expect(solution).toHaveLength(81);
  for (let index = 0; index < 81; index += 1) {
    if (givens[index] !== 0) expect(givens[index]).toBe(solution[index]);
  }
  const valid = '123456789';
  for (let index = 0; index < 9; index += 1) {
    const row = solution.slice(index * 9, index * 9 + 9);
    const column = Array.from(
      { length: 9 },
      (_, rowIndex) => solution[rowIndex * 9 + index]
    );
    const boxRow = Math.floor(index / 3) * 3;
    const boxColumn = (index % 3) * 3;
    const box = Array.from(
      { length: 9 },
      (_, cell) =>
        solution[(boxRow + Math.floor(cell / 3)) * 9 + boxColumn + (cell % 3)]
    );
    for (const group of [row, column, box]) {
      expect([...group].sort().join('')).toBe(valid);
    }
  }
}

it('생성한 문제는 유효한 9×9 스도쿠다', () => {
  for (let index = 0; index < 20; index += 1) {
    const puzzle = createPuzzle();
    expectValidPuzzle(puzzle.givens, puzzle.solution);
    expect(puzzle.givens.filter(Boolean).length).toBeGreaterThan(16);
  }
});
