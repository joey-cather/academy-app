import type { Metadata } from 'next';
import MapLab from '@/src/features/map-lab/MapLab';

export const metadata: Metadata = { title: '경로 비교 | 학원 관리 시스템' };

export default function MapLabPage() {
  return (
    <section className="mx-auto grid w-full max-w-4xl gap-5 px-4 py-8 sm:py-12">
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css"
        integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
        crossOrigin="anonymous"
        precedence="default"
      />
      <div className="grid gap-2">
        <h1 className="text-3xl font-bold tracking-tight">경로 비교</h1>
        <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-300">
          출발지와 도착지를 찍어 직선 거리와 실제 자동차 경로를 비교해 보세요.
        </p>
      </div>
      <MapLab />
    </section>
  );
}
