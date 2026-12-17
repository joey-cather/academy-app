import { createGame, STONE } from 'jgoboard';
import { expect, it } from 'vitest';
import { playAiMove } from './ai';

it('AI는 잡을 수 있는 상대 돌을 우선 따낸다', () => {
  const game = createGame({ size: 5 });
  game.board.setStone('B2', STONE.BLACK);
  game.board.setStone('A2', STONE.WHITE);
  game.board.setStone('B1', STONE.WHITE);
  game.board.setStone('B3', STONE.WHITE);
  game.currentPlayer = STONE.WHITE;

  expect(playAiMove(game, () => 0)).toBe('C2');
  expect(game.board.getStone('B2')).toBe(STONE.CLEAR);
  expect(game.captures.white).toBe(1);
});
