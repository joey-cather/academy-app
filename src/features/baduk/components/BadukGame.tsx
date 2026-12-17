'use client';

import {
  MARK,
  STONE,
  createGame,
  createRenderer,
  parseVertex,
  rules,
} from 'jgoboard';
import { useCallback, useEffect, useRef, useState } from 'react';
import { playAiMove } from '../lib/ai';
import { KOMI, pointKey, scoreBoard, stoneGroup } from '../lib/scoring';

type BoardSize = 9 | 13 | 19;
type Move = 'play' | 'pass';
type Mode = 'two' | 'ai';
type Game = ReturnType<typeof createGame>;
type Renderer = ReturnType<typeof createRenderer>;
type GameView = ReturnType<Game['getState']> & { ended: boolean };

const errorMessages: Record<string, string> = {
  occupied: '이미 돌이 놓인 자리입니다.',
  suicide: '자충수는 둘 수 없습니다.',
  ko: '패 규칙에 따라 바로 되따낼 수 없습니다.',
  out_of_bounds: '바둑판 안쪽을 선택해 주세요.',
};

function BadukBoard({ size, mode }: { size: BoardSize; mode: Mode }) {
  const [game] = useState(() =>
    createGame({
      size,
      rules: rules.japanese({ ko: 'simple', suicide: 'forbidden' }),
    })
  );
  const [view, setView] = useState<GameView>(() => ({
    ...game.getState(),
    ended: false,
  }));
  const [message, setMessage] = useState('흑이 먼저 둡니다.');
  const boardElement = useRef<HTMLDivElement>(null);
  const renderer = useRef<Renderer | null>(null);
  const markedPoint = useRef<{ x: number; y: number } | null>(null);
  const moves = useRef<Move[]>([]);
  const moveIndex = useRef(0);
  const deadStones = useRef<Set<string>>(new Set());
  const [dead, setDead] = useState<ReadonlySet<string>>(new Set());

  const clearDeadStones = useCallback(() => {
    for (const key of deadStones.current) {
      const [x, y] = key.split(',').map(Number);
      game.board.setMark({ x, y }, MARK.NONE);
    }
    deadStones.current = new Set();
    setDead(new Set());
  }, [game]);

  const isEnded = useCallback(() => {
    const index = moveIndex.current;
    return (
      index >= 2 &&
      moves.current[index - 1] === 'pass' &&
      moves.current[index - 2] === 'pass'
    );
  }, []);

  const refresh = useCallback(
    (nextMessage: string) => {
      if (markedPoint.current) {
        game.board.setMark(markedPoint.current, MARK.NONE);
      }
      markedPoint.current = game.lastMove;
      if (markedPoint.current) {
        game.board.setMark(markedPoint.current, MARK.CIRCLE);
      }
      renderer.current?.render();
      setView({ ...game.getState(), ended: isEnded() });
      setMessage(nextMessage);
    },
    [game, isEnded]
  );

  const recordMove = useCallback((move: Move) => {
    moves.current = [...moves.current.slice(0, moveIndex.current), move];
    moveIndex.current += 1;
  }, []);

  const play = useCallback(
    (vertex: string) => {
      if (isEnded()) {
        const point = parseVertex(vertex, game.board.height);
        const group = stoneGroup(game.board, point);
        if (group.length === 0) return;
        const next = new Set(deadStones.current);
        const shouldMark = !next.has(pointKey(point));
        for (const stone of group) {
          const key = pointKey(stone);
          if (shouldMark) next.add(key);
          else next.delete(key);
          game.board.setMark(stone, shouldMark ? MARK.CROSS : MARK.NONE);
        }
        deadStones.current = next;
        setDead(next);
        setMessage(
          shouldMark ? '죽은 돌로 표시했습니다.' : '표시를 해제했습니다.'
        );
        return;
      }
      if (mode === 'ai' && game.currentPlayer === STONE.WHITE) return;
      const player = game.currentPlayer === STONE.BLACK ? '흑' : '백';
      const result = game.play(vertex);
      if (!result.ok) {
        const code = 'code' in result ? String(result.code) : '';
        setMessage(errorMessages[code] ?? '이 자리에는 둘 수 없습니다.');
        return;
      }
      recordMove('play');
      refresh(`${player} ${vertex} 착수`);
    },
    [game, isEnded, mode, recordMove, refresh]
  );

  useEffect(() => {
    if (!boardElement.current) return;
    const boardRenderer = createRenderer(boardElement.current, {
      board: game.board,
      theme: 'bw-medium',
    });
    renderer.current = boardRenderer;
    boardRenderer.enableHoverPreview({
      stone: () => (isEnded() ? null : game.currentPlayer),
    });
    const unsubscribe = boardRenderer.on('click', ({ vertex }) => {
      if (vertex) play(vertex);
    });
    let active = true;
    void boardRenderer.whenReady().then(() => {
      if (active) boardRenderer.render();
    });

    return () => {
      active = false;
      unsubscribe();
      boardRenderer.destroy();
      renderer.current = null;
    };
  }, [game, isEnded, play]);

  useEffect(() => {
    if (mode !== 'ai' || view.ended || view.currentPlayer !== STONE.WHITE)
      return;
    const timer = window.setTimeout(() => {
      const previousMove = moves.current[moveIndex.current - 1];
      const vertex =
        previousMove === 'pass' ? (game.pass(), null) : playAiMove(game);
      recordMove(vertex ? 'play' : 'pass');
      refresh(vertex ? `AI가 ${vertex}에 두었습니다.` : 'AI가 패스했습니다.');
    }, 350);
    return () => window.clearTimeout(timer);
  }, [game, mode, recordMove, refresh, view.currentPlayer, view.ended]);

  const handlePass = () => {
    if (isEnded()) return;
    const player = game.currentPlayer === STONE.BLACK ? '흑' : '백';
    game.pass();
    recordMove('pass');
    refresh(
      isEnded()
        ? '양쪽이 연속으로 패스해 대국이 끝났습니다.'
        : `${player}이 패스했습니다.`
    );
  };

  const handleUndo = () => {
    if (view.ended) clearDeadStones();
    const steps =
      mode === 'ai' &&
      game.currentPlayer === STONE.BLACK &&
      moveIndex.current >= 2
        ? 2
        : 1;
    for (let step = 0; step < steps; step += 1) {
      if (!game.undo().ok) break;
      moveIndex.current -= 1;
    }
    refresh('마지막 수를 무르기했습니다.');
  };

  const handleRedo = () => {
    const steps = mode === 'ai' && game.currentPlayer === STONE.BLACK ? 2 : 1;
    for (let step = 0; step < steps; step += 1) {
      if (!game.redo().ok) break;
      moveIndex.current += 1;
    }
    refresh(
      isEnded()
        ? '양쪽이 연속으로 패스해 대국이 끝났습니다.'
        : '무른 수를 다시 두었습니다.'
    );
  };

  const handleReset = () => {
    if (
      view.moveNumber > 0 &&
      !window.confirm('대국을 처음부터 다시 시작할까요?')
    )
      return;
    game.reset();
    clearDeadStones();
    moves.current = [];
    moveIndex.current = 0;
    markedPoint.current = null;
    refresh('새 대국을 시작했습니다. 흑이 먼저 둡니다.');
  };

  const score = view.ended ? scoreBoard(game.board, view.captures, dead) : null;

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="min-w-0 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm sm:p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div
          ref={boardElement}
          className="baduk-board flex min-w-0 justify-center"
          role="img"
          aria-label={`${size}줄 바둑판. ${view.ended ? '집계 중' : `현재 ${view.currentPlayer === STONE.BLACK ? '흑' : '백'} 차례`}`}
        />
        <p className="mt-3 text-center text-xs text-zinc-500 dark:text-zinc-400">
          {view.ended
            ? '죽은 돌의 무리를 눌러 표시하거나 해제하세요.'
            : '교차점을 눌러 돌을 놓으세요.'}
        </p>
      </div>

      <aside className="space-y-4">
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="block text-sm font-semibold">바둑판 크기</h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            크기를 바꾸면 새 대국이 시작됩니다.
          </p>
          <div className="mt-3 text-sm font-medium">{size}줄</div>
          <div className="mt-5 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <p className="text-sm font-semibold">
              {view.ended
                ? '대국 종료'
                : `${view.currentPlayer === STONE.BLACK ? '흑' : '백'}${mode === 'ai' && view.currentPlayer === STONE.WHITE ? ' (AI)' : ''} 차례`}
            </p>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
              {view.moveNumber}수째 · 마지막 수 {view.lastMove || '없음'}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-lg bg-zinc-100 p-3 dark:bg-zinc-800">
                <span className="block font-medium">⚫ 흑</span>
                <span>잡은 돌 {view.captures.black}개</span>
              </div>
              <div className="rounded-lg bg-zinc-100 p-3 dark:bg-zinc-800">
                <span className="block font-medium">⚪ 백</span>
                <span>잡은 돌 {view.captures.white}개</span>
              </div>
            </div>
            <p
              role="status"
              className="mt-4 min-h-10 text-sm text-amber-700 dark:text-amber-300"
            >
              {message}
            </p>
            {score && (
              <div className="mt-3 border-t border-zinc-200 pt-4 text-sm dark:border-zinc-800">
                <p className="font-semibold">
                  {score.winner} {score.margin}집 승
                </p>
                <p className="mt-2">
                  흑 {score.black}집 = 집 {score.blackTerritory} + 잡은 돌{' '}
                  {score.blackPrisoners}
                </p>
                <p>
                  백 {score.white}집 = 집 {score.whiteTerritory} + 잡은 돌{' '}
                  {score.whitePrisoners} + 덤 {KOMI}
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  공배 {score.neutral}곳 · 죽은 돌을 표시하면 결과가 다시
                  계산됩니다.
                </p>
              </div>
            )}
          </div>
        </section>
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <button
              type="button"
              onClick={handlePass}
              disabled={view.ended}
              className="rounded-lg bg-zinc-900 px-3 py-2 font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              패스
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border border-zinc-300 px-3 py-2 font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              새 대국
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={!view.canUndo}
              className="rounded-lg border border-zinc-300 px-3 py-2 font-medium hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              무르기
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!view.canRedo}
              className="rounded-lg border border-zinc-300 px-3 py-2 font-medium hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              다시 두기
            </button>
          </div>
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
            두 번 연속 패스하면 집·잡은 돌·덤 6.5집으로 집계합니다. 죽은 돌은
            종료 후 표시해 주세요. 빅은 자동으로 구분하지 못합니다.
          </p>
        </section>
      </aside>
    </div>
  );
}

export default function BadukGame() {
  const [size, setSize] = useState<BoardSize>(9);
  const [mode, setMode] = useState<Mode>('two');

  return (
    <div>
      <div
        className="mt-6 flex flex-wrap items-center gap-2"
        role="group"
        aria-label="대국 상대"
      >
        {(
          [
            ['two', '두 사람'],
            ['ai', 'AI와 대국'],
          ] as const
        ).map(([option, label]) => (
          <button
            key={option}
            type="button"
            onClick={() => setMode(option)}
            aria-pressed={mode === option}
            className={`rounded-full px-4 py-2 text-sm font-medium ${mode === option ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'border border-zinc-300 bg-white hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
        AI는 초급 수준이며 백을 둡니다. 상대를 바꾸면 새 대국이 시작됩니다.
      </p>
      <div
        className="mt-6 flex flex-wrap items-center gap-2"
        role="group"
        aria-label="바둑판 크기"
      >
        {([9, 13, 19] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setSize(option)}
            aria-pressed={size === option}
            className={`rounded-full px-4 py-2 text-sm font-medium ${size === option ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'border border-zinc-300 bg-white hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800'}`}
          >
            {option}줄
          </button>
        ))}
      </div>
      <BadukBoard key={`${size}-${mode}`} size={size} mode={mode} />
    </div>
  );
}
