import { expect, test, vi } from 'vitest';
import { buildSky, compass } from './astronomy';

test('keeps stars and planets above the horizon and maps an eastern planet to the right', () => {
  const horizon = vi.fn((_date, _observer, ra) => ({
    azimuth: 90,
    altitude: ra === 1 ? 30 : -20,
  }));
  const sky = buildSky(
    {
      latitude: 37.5,
      longitude: 127,
      time: '2026-12-22T12:00:00.000Z',
      zone: 'Asia/Seoul',
    },
    {
      Observer: class {},
      Rotation_EQJ_HOR: () => ({}),
      VectorFromSphere: ({ lat }) => ({ x: 1, y: 0, z: lat }),
      RotateVector: (_rotation, vector) => vector,
      Equator: (body) => ({ ra: body === 'Jupiter' ? 1 : 0, dec: 0 }),
      Horizon: horizon,
    },
    {
      stars: [
        { id: 'a', geometry: { coordinates: [0, 1] }, properties: { mag: 1 } },
        { id: 'b', geometry: { coordinates: [0, -1] }, properties: { mag: 1 } },
      ],
      lines: [
        {
          id: 'Ori',
          geometry: {
            coordinates: [
              [
                [0, 1],
                [1, 1],
              ],
            ],
          },
          properties: {},
        },
      ],
      names: [
        {
          id: 'Ori',
          geometry: { coordinates: [0, 1] },
          properties: { name: 'Orion' },
        },
      ],
    }
  );

  expect(sky.stars).toHaveLength(1);
  expect(sky.lines).toHaveLength(2);
  expect(sky.labels[0].name).toBe('오리온자리');
  expect(sky.bodies.map(({ name }) => name)).toEqual(['목성']);
  expect(sky.bodies[0].position[0]).toBeCloseTo(Math.sqrt(3) / 2);
  expect(sky.bodies[0].position[1]).toBeCloseTo(0.5);
  expect(sky.sunAltitude).toBe(-20);
  expect(compass(90)).toBe('동');
});
