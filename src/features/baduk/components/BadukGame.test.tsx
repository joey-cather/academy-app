import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BadukGame from './BadukGame';

const renderer = vi.hoisted(() => ({
  click: undefined as ((payload: { vertex: string }) => void) | undefined,
}));

vi.mock('jgoboard', async (importOriginal) => ({
  ...(await importOriginal<typeof import('jgoboard')>()),
  createRenderer: () => ({
    enableHoverPreview: vi.fn(),
    on: (_event: string, listener: (payload: { vertex: string }) => void) => {
      renderer.click = listener;
      return vi.fn();
    },
    whenReady: () => Promise.resolve(),
    render: vi.fn(),
    destroy: vi.fn(),
  }),
}));

function place(vertex: string) {
  act(() => renderer.click?.({ vertex }));
}

beforeEach(() => {
  renderer.click = undefined;
});

describe('바둑 대국', () => {
  it('번갈아 착수하고 상대 돌을 따내며 잘못된 착수는 거부한다', () => {
    render(<BadukGame />);

    place('A2');
    place('A1');
    place('B1');

    expect(screen.getByText('잡은 돌 1개')).toBeInTheDocument();
    expect(screen.getByText(/3수째/)).toBeInTheDocument();
    expect(screen.getByText('백 차례')).toBeInTheDocument();

    place('B1');
    expect(screen.getByRole('status')).toHaveTextContent(
      '이미 돌이 놓인 자리입니다.'
    );
    expect(screen.getByText(/3수째/)).toBeInTheDocument();
  });

  it('연속 패스 후 종료하고 무르기와 다시 두기로 상태를 복원한다', () => {
    render(<BadukGame />);

    fireEvent.click(screen.getByRole('button', { name: '패스' }));
    fireEvent.click(screen.getByRole('button', { name: '패스' }));
    expect(screen.getByText('대국 종료')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '패스' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: '무르기' }));
    expect(screen.getByText('백 차례')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '패스' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: '다시 두기' }));
    expect(screen.getByText('대국 종료')).toBeInTheDocument();
  });

  it('종료 후 죽은 돌 표시를 점수에 반영하고 다시 해제한다', () => {
    render(<BadukGame />);
    place('A1');
    fireEvent.click(screen.getByRole('button', { name: '패스' }));
    fireEvent.click(screen.getByRole('button', { name: '패스' }));

    place('A1');
    expect(screen.getByText(/^백 7.5집 =/)).toBeInTheDocument();
    place('A1');
    expect(screen.getByText(/^백 6.5집 =/)).toBeInTheDocument();
  });

  it('바둑판 크기를 바꾸면 새 대국으로 시작한다', () => {
    render(<BadukGame />);
    place('A1');
    fireEvent.click(screen.getByRole('button', { name: '13줄' }));

    expect(
      screen.getByRole('img', { name: /13줄 바둑판/ })
    ).toBeInTheDocument();
    expect(screen.getByText(/0수째/)).toBeInTheDocument();
    expect(screen.getByText('흑 차례')).toBeInTheDocument();
  });

  it('AI 대국에서 AI가 응수하고 사람의 패스에 패스로 답해 집계한다', () => {
    vi.useFakeTimers();
    try {
      render(<BadukGame />);
      fireEvent.click(screen.getByRole('button', { name: 'AI와 대국' }));
      place('A1');
      expect(screen.getByText('백 (AI) 차례')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(350));
      expect(screen.getByText('흑 차례')).toBeInTheDocument();
      expect(screen.getByText(/2수째/)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '패스' }));
      act(() => vi.advanceTimersByTime(350));
      expect(screen.getByText('대국 종료')).toBeInTheDocument();
      expect(screen.getByText(/집 승/)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: '무르기' }));
      expect(screen.getByText('흑 차례')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
