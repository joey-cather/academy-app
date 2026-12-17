import { createBoard, STONE } from 'jgoboard';
import { describe, expect, it } from 'vitest';
import { scoreBoard } from './scoring';

describe('일본식 바둑 집계', () => {
  it('집, 잡은 돌, 덤을 합쳐 승자를 계산한다', () => {
    const board = createBoard({ size: 3 });
    for (let y = 0; y < 3; y += 1) {
      for (let x = 0; x < 3; x += 1) {
        if (x !== 1 || y !== 1) board.setStone({ x, y }, STONE.BLACK);
      }
    }

    const score = scoreBoard(board, { black: 6, white: 0 }, new Set());
    expect(score.blackTerritory).toBe(1);
    expect(score.black).toBe(7);
    expect(score.white).toBe(6.5);
    expect(score.winner).toBe('흑');
    expect(score.margin).toBe(0.5);
  });

  it('죽은 돌을 제거한 집과 포로를 다시 계산한다', () => {
    const board = createBoard({ size: 3 });
    for (let y = 0; y < 3; y += 1) {
      for (let x = 0; x < 3; x += 1) {
        board.setStone(
          { x, y },
          x === 1 && y === 1 ? STONE.WHITE : STONE.BLACK
        );
      }
    }

    const score = scoreBoard(board, { black: 0, white: 0 }, new Set(['1,1']));
    expect(score.blackTerritory).toBe(1);
    expect(score.blackPrisoners).toBe(1);
    expect(score.black).toBe(2);
  });

  it('양쪽에 닿은 빈 곳은 공배로 계산한다', () => {
    const board = createBoard({ size: 3 });
    board.setStone({ x: 0, y: 0 }, STONE.BLACK);
    board.setStone({ x: 2, y: 2 }, STONE.WHITE);

    const score = scoreBoard(board, { black: 0, white: 0 }, new Set());
    expect(score.neutral).toBe(7);
    expect(score.blackTerritory).toBe(0);
    expect(score.whiteTerritory).toBe(0);
  });
});
