import { z } from 'zod';

export type MapPoint = [latitude: number, longitude: number];

const routeSchema = z.object({
  distance: z.number().nonnegative(),
  duration: z.number().nonnegative(),
  geometry: z.object({
    type: z.literal('LineString'),
    coordinates: z.array(z.tuple([z.number(), z.number()])).min(2),
  }),
});

export type RoadRoute = {
  distance: number;
  duration: number;
  points: MapPoint[];
};

export async function fetchRoadRoute(
  start: MapPoint,
  end: MapPoint,
  signal: AbortSignal
): Promise<RoadRoute> {
  const coordinates = [start, end]
    .map(([lat, lng]) => `${lng.toFixed(6)},${lat.toFixed(6)}`)
    .join(';');
  const url = `https://routing.openstreetmap.de/routed-car/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`;
  const unavailable =
    '경로 서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
  const response = await fetch(url, { signal }).catch(() => {
    throw new Error(unavailable);
  });
  const data = await response.json().catch(() => null);
  if (data?.code === 'NoRoute' || data?.code === 'NoSegment') {
    throw new Error(
      '두 지점을 잇는 자동차 경로를 찾지 못했어요. 도로 가까이 다시 찍어 보세요.'
    );
  }
  if (!response.ok) throw new Error(unavailable);
  const route = routeSchema.safeParse(data?.routes?.[0]);
  if (!route.success) throw new Error('자동차 경로를 읽지 못했어요.');

  const { distance, duration, geometry } = route.data;
  return {
    distance,
    duration,
    points: geometry.coordinates.map(([lng, lat]) => [lat, lng]),
  };
}

function radians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

export function distanceBetween(
  [latA, lngA]: MapPoint,
  [latB, lngB]: MapPoint
) {
  const a =
    Math.sin(radians(latB - latA) / 2) ** 2 +
    Math.cos(radians(latA)) *
      Math.cos(radians(latB)) *
      Math.sin(radians(lngB - lngA) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function routePlayback(points: MapPoint[]) {
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(
      distances[i - 1] + distanceBetween(points[i - 1], points[i])
    );
  }
  const total = distances[distances.length - 1];

  return (progress: number): MapPoint => {
    if (progress <= 0) return points[0];
    if (progress >= 1 || total === 0) return points[points.length - 1];

    const position = total * progress;
    let lower = 0;
    let upper = distances.length - 1;
    while (upper - lower > 1) {
      const middle = Math.floor((lower + upper) / 2);
      if (distances[middle] <= position) lower = middle;
      else upper = middle;
    }

    const ratio =
      (position - distances[lower]) / (distances[upper] - distances[lower]);
    const [lat, lng] = points[lower];
    return [
      lat + (points[upper][0] - lat) * ratio,
      lng + (points[upper][1] - lng) * ratio,
    ];
  };
}
