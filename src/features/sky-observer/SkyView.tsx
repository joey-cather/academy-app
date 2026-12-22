'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { calculateSky, compass, type Sky } from './astronomy';
import {
  formatLocation,
  localDateTime,
  utcFromLocal,
  type Observation,
} from './observer';
import { loadScenes } from './scenes';

type SkyResult = { time: string } & ({ data: Sky } | { error: string });

export default function SkyView({ initial }: { initial: Observation }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<
    Awaited<ReturnType<typeof loadScenes>>['createSky']
  > | null>(null);
  const [time, setTime] = useState(initial.time);
  const [localTime, setLocalTime] = useState(
    localDateTime(new Date(initial.time), initial.zone)
  );
  const [result, setResult] = useState<SkyResult | null>(null);
  const [ready, setReady] = useState(false);
  const [viewError, setViewError] = useState('');
  const [timeError, setTimeError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const current = result?.time === time ? result : null;
  const sky = current && 'data' in current ? current.data : null;
  const error = current && 'error' in current ? current.error : '';
  const body = sky?.bodies.find(({ name }) => name === selected);
  const { latitude, longitude, zone } = initial;

  useEffect(() => {
    let active = true;
    void loadScenes()
      .then(({ createSky }) => {
        if (!active || !host.current) return;
        scene.current = createSky(host.current, setSelected);
        setReady(true);
      })
      .catch(() => {
        if (active)
          setViewError(
            '이 브라우저에서 3D 화면을 열지 못했어요. 아래에서 관측 결과를 확인할 수 있어요.'
          );
      });
    return () => {
      active = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void calculateSky({ latitude, longitude, time, zone })
      .then((data) => {
        if (active) setResult({ time, data });
      })
      .catch(() => {
        if (active)
          setResult({
            time,
            error:
              '밤하늘 데이터를 불러오지 못했어요. 연결을 확인한 뒤 새로고침해 주세요.',
          });
      });
    return () => {
      active = false;
    };
  }, [latitude, longitude, time, zone]);

  useEffect(() => {
    if (ready && sky) scene.current?.update(sky);
  }, [ready, sky]);

  function changeTime(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const date = utcFromLocal(localTime, zone);
    if (!date) {
      setTimeError('이 지역에 존재하는 날짜와 시간을 선택해 주세요.');
      return;
    }
    setTimeError('');
    setSelected(null);
    setTime(date.toISOString());
  }

  const skyCondition = !sky
    ? ''
    : sky.sunAltitude >= 0
      ? '태양이 지평선 위에 있어요. 지금은 낮 하늘의 천체 위치를 시뮬레이션하고 있어요.'
      : sky.sunAltitude > -18
        ? '박명 시간대예요. 실제로는 어두운 별이 잘 보이지 않을 수 있어요.'
        : '태양이 지평선 아래에 있는 밤하늘이에요.';

  return (
    <div className="grid gap-4">
      <form onSubmit={changeTime} className="flex flex-wrap items-end gap-3">
        <div className="mr-auto">
          <p className="font-semibold">{formatLocation(initial)}</p>
          <p className="text-xs text-zinc-600 dark:text-zinc-300">{zone}</p>
        </div>
        <label className="grid gap-1 text-sm font-medium">
          관측 시각
          <input
            type="datetime-local"
            required
            value={localTime}
            onChange={(event) => setLocalTime(event.target.value)}
            className="min-h-11 rounded-lg border border-zinc-300 px-3 text-base dark:border-zinc-700"
          />
        </label>
        <button
          type="submit"
          className="min-h-11 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
        >
          시각 적용
        </button>
      </form>
      {timeError && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {timeError}
        </p>
      )}

      <div className="relative overflow-hidden rounded-2xl border border-[#273c5a] bg-[radial-gradient(ellipse_at_bottom,#193252,#060e20_72%)]">
        <div ref={host} className="h-[clamp(18rem,53svh,34rem)] w-full" />
        {(!ready || !sky) && (
          <p
            role="status"
            className="pointer-events-none absolute inset-x-4 bottom-4 rounded-lg bg-[#081326]/90 px-3 py-2 text-sm text-slate-200"
          >
            {error || viewError || '관측 위치의 밤하늘을 계산하는 중…'}
          </p>
        )}
      </div>
      {ready && sky && (
        <div className="flex flex-wrap items-center gap-2">
          {['북', '동', '남', '서'].map((name, index) => (
            <button
              key={name}
              type="button"
              aria-label={`${name}쪽 보기`}
              onClick={() => scene.current?.lookAt(index * 90, 25)}
              className="size-11 rounded-lg border border-zinc-300 text-sm font-semibold dark:border-zinc-700"
            >
              {name}
            </button>
          ))}
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            드래그해서 하늘을 둘러보세요.
          </p>
        </div>
      )}
      {skyCondition && (
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          {skyCondition}
        </p>
      )}

      {sky && (
        <div className="grid gap-3 sm:grid-cols-2">
          <section className="grid content-start gap-2 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <h2 className="font-semibold">지평선 위의 행성과 달</h2>
            {sky.bodies.length ? (
              <ul className="grid gap-1">
                {sky.bodies.map((item) => (
                  <li key={item.name}>
                    <button
                      type="button"
                      aria-pressed={selected === item.name}
                      onClick={() => {
                        setSelected(item.name);
                        scene.current?.lookAt(item.azimuth, item.altitude);
                      }}
                      className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-sm hover:bg-zinc-100 aria-pressed:bg-blue-100 dark:hover:bg-zinc-800 dark:aria-pressed:bg-blue-950"
                    >
                      <span>{item.name}</span>
                      <span className="tabular-nums text-zinc-600 dark:text-zinc-300">
                        {compass(item.azimuth)} · 고도{' '}
                        {item.altitude.toFixed(1)}°
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-zinc-600 dark:text-zinc-300">
                선택한 시각에는 표시할 행성과 달이 없어요.
              </p>
            )}
            {body && (
              <p
                role="status"
                className="px-2 text-xs tabular-nums text-zinc-600 dark:text-zinc-300"
              >
                {body.name} · 방위각 {body.azimuth.toFixed(1)}°
              </p>
            )}
          </section>
          <section className="grid content-start gap-2 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <h2 className="font-semibold">지평선 위의 별자리</h2>
            <p className="text-sm leading-7 text-zinc-600 dark:text-zinc-300">
              {sky.labels.map(({ name }) => name).join(' · ') ||
                '표시할 별자리 이름이 없어요.'}
            </p>
          </section>
        </div>
      )}
      <p className="text-xs text-zinc-600 dark:text-zinc-300">
        별과 별자리 데이터 ·{' '}
        <a className="underline" href="https://github.com/ofrohn/d3-celestial">
          d3-celestial
        </a>
      </p>
    </div>
  );
}
