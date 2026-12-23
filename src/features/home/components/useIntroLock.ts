import { captureAnalytics } from '@/src/shared/lib/captureAnalytics';
import { useEffect, useRef, useState } from 'react';
import {
  getIntroLock,
  submitIntroUnlock,
  type UnlockMethod,
  type UnlockStatus,
} from '../api/introUnlock';

export function useIntroLock(onEnter: () => void) {
  const [{ failures, until }, setStatus] = useState<UnlockStatus>({
    failures: 0,
    until: 0,
  });
  const [clock, setClock] = useState(0);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const mounted = useRef(false);
  const locked = until > 0 && (clock === 0 || until > clock);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    void getIntroLock()
      .then(({ data }) => {
        if (active) {
          setClock(Date.now());
          setStatus(data);
        }
      })
      .catch(() => {
        if (active)
          setError('잠금 상태를 불러오지 못했어요. 다시 입력해 주세요.');
      })
      .finally(() => {
        if (active) setPending(false);
      });
    return () => {
      active = false;
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!until) return;
    const interval = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [until]);

  async function attempt(method: UnlockMethod, value: string) {
    if (pending || submitting.current || locked) return;
    submitting.current = true;
    setPending(true);
    setError('');
    void captureAnalytics({ name: 'unlock_attempted', method });

    try {
      const { data } = await submitIntroUnlock({ method, value });
      if (!mounted.current) return;
      setClock(Date.now());
      setStatus(data);
      if (data.unlocked) {
        void captureAnalytics({ name: 'unlock_succeeded', method });
        onEnter();
      }
    } catch {
      if (mounted.current)
        setError('입력을 확인하지 못했어요. 다시 시도해 주세요.');
    } finally {
      submitting.current = false;
      if (mounted.current) setPending(false);
    }
  }

  const seconds = Math.max(0, Math.ceil((until - clock) / 1000));
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return {
    attempt,
    locked,
    pending,
    time,
    notice: locked
      ? '5회 실패하여 10분 동안 잠겼어요.'
      : error ||
        (until
          ? '잠금이 풀렸어요. 다시 입력할 수 있어요.'
          : failures
            ? `입력이 올바르지 않아요. ${failures}/5회 실패 · 5회 실패 시 10분 동안 잠겨요.`
            : ''),
  };
}
