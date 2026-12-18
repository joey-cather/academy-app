import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import SudokuGame from './SudokuGame';

const initialPuzzle = {
  givens: Array.from(
    '530070000600195000098000060800060003400803001700020006060000280000419005000080079',
    Number
  ),
  solution: Array.from(
    '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
    Number
  ),
};

it('숫자를 입력하고 오답을 확인한 뒤 힌트로 고칠 수 있다', () => {
  render(<SudokuGame initialPuzzle={initialPuzzle} />);

  fireEvent.click(screen.getByRole('gridcell', { name: '1행 3열, 빈 칸' }));
  fireEvent.click(screen.getByRole('button', { name: '1' }));
  fireEvent.click(screen.getByRole('button', { name: '정답 확인' }));
  expect(screen.getByRole('status')).toHaveTextContent(
    '틀린 칸이 1개 있습니다.'
  );
  expect(
    screen.getByRole('gridcell', { name: '1행 3열, 1, 오답' })
  ).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: '힌트' }));
  expect(
    screen.getByRole('gridcell', { name: '1행 3열, 4' })
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '정답 확인' }));
  expect(screen.getByRole('status')).toHaveTextContent(
    '지금까지 입력한 숫자는 모두 맞아요.'
  );
});
