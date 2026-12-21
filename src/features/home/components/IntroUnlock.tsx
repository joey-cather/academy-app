import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { UnlockMethod } from '../api/introUnlock';
import styles from './IntroUnlock.module.css';

const DOTS = Array.from({ length: 9 }, (_, index) => ({
  id: index + 1,
  x: 20 + (index % 3) * 30,
  y: 20 + Math.floor(index / 3) * 30,
}));

type Props = {
  children: ReactNode;
  disabled: boolean;
  onAttempt: (method: UnlockMethod, value: string) => void;
};

type Point = { x: number; y: number };

function crossedDots(
  from: Point,
  to: Point,
  selected: number[],
  radius: number
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;

  return DOTS.flatMap((dot) => {
    if (selected.includes(dot.id)) return [];
    const projection = lengthSquared
      ? ((dot.x - from.x) * dx + (dot.y - from.y) * dy) / lengthSquared
      : 0;
    const t = Math.min(1, Math.max(0, projection));
    const distance = Math.hypot(
      dot.x - from.x - t * dx,
      dot.y - from.y - t * dy
    );
    return distance <= radius ? [{ id: dot.id, t }] : [];
  })
    .sort((a, b) => a.t - b.t)
    .map(({ id }) => id);
}

export default function IntroUnlock({ children, disabled, onAttempt }: Props) {
  const [method, setMethod] = useState<UnlockMethod>('pin');
  const [pin, setPin] = useState('');
  const [points, setPoints] = useState<number[]>([]);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [feedback, setFeedback] = useState('');
  const gesture = useRef<{
    id: number;
    points: number[];
    previous?: Point;
  } | null>(null);

  function submit(value: string) {
    if (disabled) return;

    if (method === 'pattern' && value.length < 4) {
      setFeedback('점을 4개 이상 연결해 주세요.');
      return;
    }

    setFeedback('');
    setPin('');
    setPoints([]);
    onAttempt(method, value);
  }

  function selectMethod(next: UnlockMethod) {
    setMethod(next);
    setPin('');
    setPoints([]);
    setFeedback('');
  }

  function track(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.id !== event.pointerId) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    const point = { x, y };
    const hits = crossedDots(
      gesture.current.previous ?? point,
      point,
      gesture.current.points,
      Math.min(14, Math.max(8, (22 / bounds.width) * 100))
    );
    gesture.current.previous = point;
    if (hits.length) {
      gesture.current.points = [...gesture.current.points, ...hits];
      setPoints(gesture.current.points);
    }
    setCursor(point);
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (disabled || gesture.current || event.button !== 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { id: event.pointerId, points: [] };
    setFeedback('');
    setPoints([]);
    track(event);
  }

  function finish(event: PointerEvent<HTMLDivElement>, cancelled: boolean) {
    if (gesture.current?.id !== event.pointerId) return;

    if (!cancelled) track(event);
    const value = gesture.current.points.join('');
    gesture.current = null;
    setCursor(null);
    setPoints([]);
    if (!cancelled && value) submit(value);
  }

  const line = points.map((id) => DOTS[id - 1]);
  if (cursor && line.length) line.push({ id: 0, ...cursor });

  return (
    <div className={styles.unlock}>
      <section aria-labelledby="unlock-title" className={styles.panel}>
        <h2 id="unlock-title">
          {method === 'pin' ? '6자리 PIN 입력' : '점 4개 이상 연결'}
        </h2>
        {method === 'pin' ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (pin.length === 6) submit(pin);
            }}
          >
            <label className={styles.pinField}>
              <span className={styles.pinSlots} aria-hidden="true">
                {Array.from({ length: 6 }, (_, index) => (
                  <span
                    key={index}
                    data-filled={index < pin.length}
                    data-current={index === pin.length}
                  />
                ))}
              </span>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                aria-label="6자리 PIN"
                maxLength={6}
                value={pin}
                disabled={disabled}
                onChange={(event) =>
                  setPin(event.target.value.replace(/[^0-9]/g, ''))
                }
              />
            </label>
            <button type="submit" disabled={disabled || pin.length !== 6}>
              확인
            </button>
          </form>
        ) : (
          <>
            <div
              className={styles.board}
              role="group"
              aria-label="패턴 점 9개"
              onPointerDown={start}
              onPointerMove={track}
              onPointerUp={(event) => finish(event, false)}
              onPointerCancel={(event) => finish(event, true)}
              onLostPointerCapture={(event) => finish(event, true)}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <polyline
                  points={line.map(({ x, y }) => `${x},${y}`).join(' ')}
                />
              </svg>
              {DOTS.map(({ id, x, y }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={`점 ${id}`}
                  aria-pressed={points.includes(id)}
                  disabled={disabled}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  onClick={(event) => {
                    if (event.detail !== 0) return;
                    setFeedback('');
                    setPoints((previous) =>
                      previous.includes(id) ? previous : [...previous, id]
                    );
                  }}
                />
              ))}
            </div>
            {points.length > 0 && !cursor && (
              <div className={styles.patternActions}>
                <button type="button" onClick={() => setPoints([])}>
                  지우기
                </button>
                <button
                  type="button"
                  disabled={disabled || points.length < 4}
                  onClick={() => submit(points.join(''))}
                >
                  확인
                </button>
              </div>
            )}
          </>
        )}
        {feedback && (
          <p className={styles.feedback} role="status">
            {feedback}
          </p>
        )}
        <div className={styles.details}>{children}</div>
      </section>
      <nav className={styles.tabs} aria-label="잠금 해제 방식">
        <button
          type="button"
          aria-pressed={method === 'pin'}
          onClick={() => selectMethod('pin')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {[6, 12, 18].flatMap((x) =>
              [5, 11, 17].map((y) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="1.45" />
              ))
            )}
            <circle cx="12" cy="22" r="1.15" />
          </svg>
          <span>PIN</span>
        </button>
        <button
          type="button"
          aria-pressed={method === 'pattern'}
          onClick={() => selectMethod('pattern')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M5 6h14l-7 12H5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="5" cy="6" r="2.5" />
            <circle cx="19" cy="6" r="2.5" />
            <circle cx="12" cy="18" r="2.5" />
            <circle cx="5" cy="18" r="2.5" />
          </svg>
          <span>점 연결</span>
        </button>
      </nav>
    </div>
  );
}
