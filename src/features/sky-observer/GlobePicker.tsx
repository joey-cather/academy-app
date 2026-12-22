'use client';

import { useRouter } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  findTimeZone,
  formatLocation,
  localDateTime,
  utcFromLocal,
  type Location,
} from './observer';
import { loadScenes } from './scenes';

export default function GlobePicker() {
  const router = useRouter();
  const host = useRef<HTMLDivElement>(null);
  const globe = useRef<ReturnType<
    Awaited<ReturnType<typeof loadScenes>>['createGlobe']
  > | null>(null);
  const request = useRef({ id: 0 });
  const [location, setLocation] = useState<Location | null>(null);
  const [zone, setZone] = useState('');
  const [localTime, setLocalTime] = useState('');
  const [error, setError] = useState('');
  const [stage, setStage] = useState('지구본을 불러오는 중…');

  const choose = useCallback((next: Location) => {
    const id = ++request.current.id;
    setLocation(next);
    setError('');
    setZone('');
    setLocalTime('');

    function setObserverTime(value: string) {
      if (request.current.id !== id) return;
      setZone(value);
      setLocalTime(`${localDateTime(new Date(), value).slice(0, 10)}T21:00`);
    }

    void findTimeZone(next)
      .then(setObserverTime)
      .catch(() => setObserverTime('UTC'));
  }, []);

  useEffect(() => {
    let active = true;
    const pending = request.current;
    void loadScenes()
      .then(({ createGlobe }) => {
        if (!active || !host.current) return;
        globe.current = createGlobe(host.current, choose, () =>
          setStage(
            '지표 이미지를 불러오지 못했어요. 연결을 확인한 뒤 새로고침해 주세요.'
          )
        );
        setStage('');
      })
      .catch(() => {
        if (active)
          setStage(
            '3D 지구본을 열 수 없어요. WebGL을 지원하는 브라우저에서 다시 시도해 주세요.'
          );
      });
    return () => {
      active = false;
      pending.id++;
      globe.current?.dispose();
      globe.current = null;
    };
  }, [choose]);

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!location || !zone) return;
    const time = utcFromLocal(localTime, zone);
    if (!time) {
      setError('이 지역에 존재하는 날짜와 시간을 선택해 주세요.');
      return;
    }
    const query = new URLSearchParams({
      lat: location.latitude.toFixed(6),
      lng: location.longitude.toFixed(6),
      at: time.toISOString(),
      zone,
    });
    router.push(`/sky-observer/observe?${query}`);
  }

  return (
    <div className="grid gap-4">
      <div className="relative overflow-hidden rounded-2xl border border-[#263955] bg-[#081326]">
        <div ref={host} className="h-[clamp(18rem,50svh,31rem)] w-full" />
        {stage && (
          <p
            role="status"
            className="pointer-events-none absolute inset-x-4 bottom-4 rounded-lg bg-[#081326]/90 px-3 py-2 text-sm text-slate-200"
          >
            {stage}
          </p>
        )}
      </div>

      <form
        onSubmit={start}
        className="grid gap-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-5"
      >
        <div>
          <h2 className="font-semibold">관측 장소</h2>
          <p
            aria-live="polite"
            className="mt-1 text-sm text-zinc-600 dark:text-zinc-300"
          >
            {location
              ? formatLocation(location)
              : '지구본을 돌려 관측할 위치를 찍어 주세요.'}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm font-medium">
            날짜와 시각{' '}
            {zone && (
              <span className="text-xs font-normal text-zinc-600 dark:text-zinc-300">
                {zone}
              </span>
            )}
            <input
              type="datetime-local"
              required
              disabled={!zone}
              value={localTime}
              onChange={(event) => setLocalTime(event.target.value)}
              className="min-h-11 rounded-lg border border-zinc-300 px-3 text-base dark:border-zinc-700"
            />
          </label>
          <button
            type="submit"
            disabled={!zone || !localTime}
            className="min-h-11 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            관측 시작
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
      </form>
      <p className="text-xs text-zinc-600 dark:text-zinc-300">
        지구 이미지 ·{' '}
        <a
          className="underline"
          href="https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_2k_earth_daymap.jpg"
        >
          Solar System Scope
        </a>{' '}
        ·{' '}
        <a
          className="underline"
          href="https://creativecommons.org/licenses/by/4.0/"
        >
          CC BY 4.0
        </a>
      </p>
    </div>
  );
}
