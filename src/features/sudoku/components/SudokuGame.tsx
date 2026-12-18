'use client';

import { useRef, useState } from 'react';
import { createPuzzle, type SudokuPuzzle } from '../lib/puzzle';

export default function SudokuGame({
  initialPuzzle,
}: {
  initialPuzzle: SudokuPuzzle;
}) {
  const [puzzle, setPuzzle] = useState(initialPuzzle);
  const [entries, setEntries] = useState<number[]>(() => [
    ...initialPuzzle.givens,
  ]);
  const [selected, setSelected] = useState<number | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [won, setWon] = useState(false);
  const [message, setMessage] = useState('빈 칸을 선택하고 숫자를 입력하세요.');
  const cells = useRef<Array<HTMLButtonElement | null>>([]);

  const startNewGame = () => {
    const next = createPuzzle();
    setPuzzle(next);
    setEntries([...next.givens]);
    setSelected(null);
    setShowErrors(false);
    setWon(false);
    setMessage('새 문제가 시작됐습니다.');
  };

  const enterNumber = (value: number, index = selected) => {
    if (index === null || puzzle.givens[index] !== 0 || won) return;
    const next = [...entries];
    next[index] = value;
    setEntries(next);
    setShowErrors(false);
    if (next.every((entry, index) => entry === puzzle.solution[index])) {
      setWon(true);
      setMessage('축하합니다! 스도쿠를 완성했어요.');
    } else {
      setMessage(
        value === 0 ? '숫자를 지웠습니다.' : `${value}을(를) 입력했습니다.`
      );
    }
  };

  const checkAnswers = () => {
    const errors = entries.filter(
      (entry, index) => entry !== 0 && entry !== puzzle.solution[index]
    ).length;
    setShowErrors(true);
    setMessage(
      errors > 0
        ? `틀린 칸이 ${errors}개 있습니다.`
        : entries.includes(0)
          ? '지금까지 입력한 숫자는 모두 맞아요.'
          : '축하합니다! 스도쿠를 완성했어요.'
    );
    if (errors === 0 && !entries.includes(0)) setWon(true);
  };

  const giveHint = () => {
    if (selected === null || puzzle.givens[selected] !== 0 || won) {
      setMessage('힌트를 받을 빈 칸을 선택하세요.');
      return;
    }
    const next = [...entries];
    next[selected] = puzzle.solution[selected];
    setEntries(next);
    setShowErrors(false);
    if (next.every((entry, index) => entry === puzzle.solution[index])) {
      setWon(true);
      setMessage('축하합니다! 스도쿠를 완성했어요.');
    } else {
      setMessage('선택한 칸에 힌트를 채웠습니다.');
    }
  };

  const handleCellKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (/^[1-9]$/.test(event.key)) {
      event.preventDefault();
      setSelected(index);
      enterNumber(Number(event.key), index);
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      setSelected(index);
      enterNumber(0, index);
      return;
    }
    const offsets: Record<string, number> = {
      ArrowUp: -9,
      ArrowDown: 9,
      ArrowLeft: -1,
      ArrowRight: 1,
    };
    const offset = offsets[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    const next = index + offset;
    if (
      next >= 0 &&
      next < 81 &&
      (Math.abs(offset) === 9 || Math.floor(next / 9) === Math.floor(index / 9))
    ) {
      cells.current[next]?.focus();
    }
  };

  return (
    <section
      className="mt-6 flex flex-col gap-5 md:flex-row md:items-start"
      aria-label="스도쿠 게임"
    >
      <div
        className="grid aspect-square w-full max-w-[540px] grid-cols-9 overflow-hidden rounded-lg border-2 border-zinc-800 bg-zinc-800 shadow-sm dark:border-zinc-400 dark:bg-zinc-400"
        role="grid"
        aria-label="9×9 스도쿠 판"
      >
        {entries.map((value, index) => {
          const row = Math.floor(index / 9);
          const column = index % 9;
          const fixed = puzzle.givens[index] !== 0;
          const active = selected === index;
          const peer =
            selected !== null &&
            (row === Math.floor(selected / 9) ||
              column === selected % 9 ||
              (Math.floor(row / 3) ===
                Math.floor(Math.floor(selected / 9) / 3) &&
                Math.floor(column / 3) === Math.floor((selected % 9) / 3)));
          const wrong =
            showErrors && value !== 0 && value !== puzzle.solution[index];
          return (
            <button
              key={index}
              ref={(node) => {
                cells.current[index] = node;
              }}
              type="button"
              role="gridcell"
              aria-label={`${row + 1}행 ${column + 1}열, ${value || '빈 칸'}${fixed ? ', 기본 숫자' : ''}${wrong ? ', 오답' : ''}`}
              aria-selected={active}
              onClick={() => setSelected(index)}
              onKeyDown={(event) => handleCellKeyDown(event, index)}
              className={`aspect-square min-w-0 border-b border-r text-lg font-semibold focus:relative focus:z-10 focus:outline-2 focus:outline-blue-600 sm:text-2xl ${column % 3 === 2 && column !== 8 ? 'border-r-2 border-r-zinc-800 dark:border-r-zinc-400' : 'border-r-zinc-300 dark:border-r-zinc-600'} ${row % 3 === 2 && row !== 8 ? 'border-b-2 border-b-zinc-800 dark:border-b-zinc-400' : 'border-b-zinc-300 dark:border-b-zinc-600'} ${wrong ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' : active ? 'bg-blue-200 text-blue-950 dark:bg-blue-800 dark:text-white' : peer ? 'bg-blue-50 dark:bg-zinc-700' : 'bg-white dark:bg-zinc-900'} ${fixed && !wrong && !active ? 'text-zinc-900 dark:text-zinc-100' : !wrong && !active ? 'text-blue-700 dark:text-blue-300' : ''}`}
            >
              {value || ''}
            </button>
          );
        })}
      </div>
      <div className="w-full max-w-[540px] md:max-w-56">
        <p
          role="status"
          aria-live="polite"
          className="min-h-12 text-sm text-zinc-700 dark:text-zinc-200"
        >
          {message}
        </p>
        <div
          className="mt-3 grid grid-cols-5 gap-2 md:grid-cols-3"
          aria-label="숫자 입력"
        >
          {Array.from({ length: 9 }, (_, index) => index + 1).map((number) => (
            <button
              key={number}
              type="button"
              onClick={() => enterNumber(number)}
              disabled={
                selected === null || won || puzzle.givens[selected] !== 0
              }
              className="rounded-lg border border-zinc-300 bg-white py-2 text-lg font-semibold text-zinc-900 hover:bg-blue-50 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
            >
              {number}
            </button>
          ))}
          <button
            type="button"
            onClick={() => enterNumber(0)}
            disabled={selected === null || won || puzzle.givens[selected] !== 0}
            className="col-span-1 rounded-lg border border-zinc-300 bg-white py-2 text-sm font-medium text-zinc-900 hover:bg-blue-50 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          >
            지우기
          </button>
        </div>
        <div className="mt-5 flex flex-wrap gap-2 md:flex-col">
          <button
            type="button"
            onClick={checkAnswers}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            정답 확인
          </button>
          <button
            type="button"
            onClick={giveHint}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            힌트
          </button>
          <button
            type="button"
            onClick={startNewGame}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            새 게임
          </button>
        </div>
        <p className="mt-5 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
          칸을 누르고 숫자 버튼이나 키보드 1–9를 사용하세요. 방향키로 이동하고
          Delete로 지울 수 있어요.
        </p>
      </div>
    </section>
  );
}
