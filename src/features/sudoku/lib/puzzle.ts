import { makepuzzle, solvepuzzle } from 'sudoku';

export type SudokuPuzzle = {
  givens: number[];
  solution: number[];
};

export function createPuzzle(): SudokuPuzzle {
  const generated = makepuzzle() as Array<number | null>;
  const solved = solvepuzzle(generated) as number[] | null;
  if (!solved || generated.length !== 81 || solved.length !== 81) {
    throw new Error('스도쿠 문제를 생성하지 못했습니다.');
  }
  return {
    givens: generated.map((value) => (value === null ? 0 : value + 1)),
    solution: solved.map((value) => value + 1),
  };
}
