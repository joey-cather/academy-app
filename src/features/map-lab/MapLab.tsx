'use client';

import Script from 'next/script';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Leaflet, MapLayers, MapView } from './leaflet';
import {
  distanceBetween,
  fetchRoadRoute,
  routePlayback,
  type MapPoint,
  type RoadRoute,
} from './route';

const CENTER: MapPoint = [37.536, 126.931];
const MARKERS = [
  { label: '출발', color: '#15803d' },
  { label: '도착', color: '#be123c' },
];

type RouteResult = { points: MapPoint[] } & (
  { route: RoadRoute } | { error: string }
);

function formatDistance(meters: number) {
  return meters < 1000
    ? `${Math.round(meters)} m`
    : `${(meters / 1000).toFixed(1)} km`;
}

function formatDuration(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes < 60
    ? `약 ${minutes}분`
    : `약 ${Math.floor(minutes / 60)}시간 ${minutes % 60}분`;
}

export default function MapLab() {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<{
    map: MapView;
    layers: MapLayers;
    replay: MapLayers;
  } | null>(null);
  const frame = useRef<number | null>(null);
  const [leaflet, setLeaflet] = useState<Leaflet | null>(null);
  const [mapError, setMapError] = useState(false);
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [result, setResult] = useState<RouteResult | null>(null);
  const [playing, setPlaying] = useState(false);

  const current = result?.points === points ? result : null;
  const route = current && 'route' in current ? current.route : null;
  const error = current && 'error' in current ? current.error : null;
  const [start, end] = points;

  const cancelReplay = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    view.current?.replay.clearLayers();
    setPlaying(false);
  }, []);

  const selectPoint = useCallback(
    (point: MapPoint) => {
      cancelReplay();
      setPoints((previous) =>
        previous.length === 1 ? [previous[0], point] : [point]
      );
    },
    [cancelReplay]
  );

  useEffect(() => {
    if (!leaflet || !host.current) return;

    const map = leaflet
      .map(host.current, { scrollWheelZoom: true })
      .setView(CENTER, 13);
    leaflet
      .tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      })
      .addTo(map);
    view.current = {
      map,
      layers: leaflet.layerGroup().addTo(map),
      replay: leaflet.layerGroup().addTo(map),
    };
    map.on('click', ({ latlng }) => selectPoint([latlng.lat, latlng.lng]));

    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
      view.current = null;
      map.remove();
    };
  }, [leaflet, selectPoint]);

  useEffect(() => {
    if (points.length !== 2) return;

    const controller = new AbortController();
    // Leave at least one second between requests to the public demo server.
    const timer = window.setTimeout(() => {
      void fetchRoadRoute(points[0], points[1], controller.signal)
        .then((route) => {
          if (!controller.signal.aborted) setResult({ points, route });
        })
        .catch((failure: unknown) => {
          if (!controller.signal.aborted) {
            setResult({
              points,
              error:
                failure instanceof Error
                  ? failure.message
                  : '경로를 불러오지 못했어요.',
            });
          }
        });
    }, 1050);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [points]);

  useEffect(() => {
    const target = view.current;
    if (!leaflet || !target) return;

    const { layers, map } = target;
    layers.clearLayers();
    if (start && end) {
      if (route) {
        leaflet
          .polyline(route.points, { color: '#fff', weight: 8 })
          .addTo(layers);
        leaflet
          .polyline(route.points, { color: '#1d4ed8', weight: 5 })
          .addTo(layers);
      }
      leaflet
        .polyline([start, end], {
          color: '#b45309',
          weight: 3,
          dashArray: '6 8',
        })
        .addTo(layers);
      if (route)
        map.fitBounds([start, end, ...route.points], {
          padding: [30, 32],
          maxZoom: 16,
          animate: false,
        });
    }

    points.forEach((point, index) => {
      const marker = MARKERS[index];
      leaflet
        .circleMarker(point, {
          radius: 8,
          color: '#fff',
          weight: 3,
          fillColor: marker.color,
          fillOpacity: 1,
        })
        .addTo(layers)
        .bindTooltip(marker.label, { permanent: true, direction: 'top' });
    });
  }, [leaflet, points, route, start, end]);

  function play() {
    if (!leaflet || !view.current || !route || frame.current !== null) return;

    const { replay } = view.current;
    replay.clearLayers();
    const pointAt = routePlayback(route.points);
    const marker = leaflet
      .circleMarker(pointAt(0), {
        radius: 9,
        color: '#172554',
        weight: 3,
        fillColor: '#facc15',
        fillOpacity: 1,
      })
      .addTo(replay);

    // Replay at a fixed duration so long trips can be explored quickly.
    const started = performance.now();
    function advance(now: number) {
      const progress = Math.min(1, (now - started) / 6500);
      marker.setLatLng(pointAt(progress));
      if (progress < 1) frame.current = requestAnimationFrame(advance);
      else {
        frame.current = null;
        setPlaying(false);
      }
    }

    setPlaying(true);
    frame.current = requestAnimationFrame(advance);
  }

  const status =
    error ??
    (playing
      ? '마커가 자동차 경로를 따라 움직이는 중이에요.'
      : route
        ? '세 번째 점을 찍으면 새 출발지가 돼요.'
        : end
          ? '자동차 경로를 찾는 중…'
          : start
            ? '도착지를 찍어 주세요.'
            : '출발지를 찍어 주세요.');

  return (
    <div className="grid gap-4">
      <Script
        src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"
        integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="
        crossOrigin="anonymous"
        onReady={() => {
          const library = (window as Window & { L?: Leaflet }).L;
          if (library) setLeaflet(library);
          else setMapError(true);
        }}
        onError={() => setMapError(true)}
      />

      <div className="relative isolate overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900">
        <div
          ref={host}
          className="h-[clamp(19rem,54svh,34rem)] w-full"
          aria-label="출발지와 도착지를 선택하는 지도"
        />
        {!leaflet && (
          <p
            className="pointer-events-none absolute inset-0 grid place-items-center p-4 text-center text-sm text-zinc-600 dark:text-zinc-300"
            role="status"
          >
            {mapError
              ? '지도를 불러오지 못했어요. 연결을 확인하고 새로고침해 주세요.'
              : '지도를 불러오는 중…'}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!points.length}
          onClick={() => {
            cancelReplay();
            setPoints([]);
          }}
          className="min-h-11 rounded-lg border border-zinc-300 px-3 text-sm font-semibold disabled:opacity-50 dark:border-zinc-700"
        >
          초기화
        </button>
        <button
          type="button"
          disabled={!route}
          onClick={playing ? cancelReplay : play}
          className="min-h-11 rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {playing ? '재생 중지' : '경로 재생'}
        </button>
      </div>

      {leaflet && (
        <p
          role="status"
          className={`text-sm ${error ? 'text-red-700 dark:text-red-300' : 'text-zinc-600 dark:text-zinc-300'}`}
        >
          {status}
        </p>
      )}

      {start && end && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
            <dt className="text-sm font-medium text-amber-800 dark:text-amber-300">
              직선 거리 · 점선
            </dt>
            <dd className="mt-1 font-semibold tabular-nums">
              {formatDistance(distanceBetween(start, end))}
            </dd>
          </div>
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
            <dt className="text-sm font-medium text-blue-800 dark:text-blue-300">
              자동차 경로 · 실선
            </dt>
            <dd className="mt-1 font-semibold tabular-nums">
              {route ? formatDistance(route.distance) : '—'}
            </dd>
          </div>
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
            <dt className="text-sm font-medium">예상 소요 시간</dt>
            <dd className="mt-1 font-semibold tabular-nums">
              {route ? formatDuration(route.duration) : '—'}
            </dd>
          </div>
        </dl>
      )}

      <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-300">
        <a
          className="underline"
          href="https://routing.openstreetmap.de/about.html"
        >
          경로 제공 · OSRM / FOSSGIS
        </a>
        <a className="underline" href="https://www.openstreetmap.org/fixthemap">
          지도 오류 제보
        </a>
      </p>
    </div>
  );
}
