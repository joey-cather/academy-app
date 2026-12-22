import { expect, test } from 'vitest';
import { localDateTime, observationFromQuery, utcFromLocal } from './observer';

test('interprets the same clock time in the chosen observation zone', () => {
  expect(utcFromLocal('2026-12-22T21:00', 'Asia/Seoul')?.toISOString()).toBe(
    '2026-12-22T12:00:00.000Z'
  );
  expect(
    utcFromLocal('2026-12-22T21:00', 'Australia/Sydney')?.toISOString()
  ).toBe('2026-12-22T10:00:00.000Z');
  expect(
    localDateTime(new Date('2026-12-22T12:00:00Z'), 'Australia/Sydney')
  ).toBe('2026-12-22T23:00');
});

test('rejects a skipped DST time and chooses the earlier repeated time', () => {
  expect(utcFromLocal('2026-03-08T02:30', 'America/New_York')).toBeNull();
  expect(
    utcFromLocal('2026-11-01T01:30', 'America/New_York')?.toISOString()
  ).toBe('2026-11-01T05:30:00.000Z');
});

test('rejects out-of-range locations and invalid zones from the URL', () => {
  const query = {
    lat: '37.5',
    lng: '127',
    at: '2026-12-22T12:00:00.000Z',
    zone: 'Asia/Seoul',
  };
  expect(observationFromQuery(query)).toMatchObject({
    latitude: 37.5,
    longitude: 127,
  });
  expect(observationFromQuery({ ...query, lat: '91' })).toBeNull();
  expect(observationFromQuery({ ...query, zone: 'Invalid/Place' })).toBeNull();
});
