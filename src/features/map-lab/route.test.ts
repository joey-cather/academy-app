import { expect, test, vi } from 'vitest';
import {
  distanceBetween,
  fetchRoadRoute,
  routePlayback,
  type MapPoint,
} from './route';

test('places the replay marker by distance, including on segments of different lengths', () => {
  const points: MapPoint[] = [
    [0, 0],
    [0, 1],
    [0, 1],
    [0, 4],
  ];
  const position = routePlayback(points);

  expect(position(0)).toEqual([0, 0]);
  expect(position(0.5)[1]).toBeCloseTo(2);
  expect(position(1)).toEqual([0, 4]);
  expect(distanceBetween(points[0], points[1])).toBeCloseTo(111195, 0);
});

test('sends longitude first to OSRM and returns latitude first for Leaflet', async () => {
  const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({
      code: 'Ok',
      routes: [
        {
          distance: 3000,
          duration: 420,
          geometry: {
            type: 'LineString',
            coordinates: [
              [126.9, 37.5],
              [126.91, 37.52],
            ],
          },
        },
      ],
    })
  );
  const signal = new AbortController().signal;

  try {
    const route = await fetchRoadRoute([37.5, 126.9], [37.52, 126.91], signal);
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringContaining('126.900000,37.500000;126.910000,37.520000'),
      { signal }
    );
    expect(route).toEqual({
      distance: 3000,
      duration: 420,
      points: [
        [37.5, 126.9],
        [37.52, 126.91],
      ],
    });
  } finally {
    fetcher.mockRestore();
  }
});
