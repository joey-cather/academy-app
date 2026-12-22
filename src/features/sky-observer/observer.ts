export type Location = { latitude: number; longitude: number };
export type Observation = Location & { time: string; zone: string };

const timezoneUrl = 'https://cdn.jsdelivr.net/npm/tz-lookup@6.1.25/+esm';

export async function findTimeZone({ latitude, longitude }: Location) {
  const { default: lookup } = (await import(
    /* webpackIgnore: true */ /* turbopackIgnore: true */ timezoneUrl
  )) as { default: (latitude: number, longitude: number) => string };
  return lookup(latitude, longitude);
}

function formatter(zone: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

export function localDateTime(date: Date, zone: string) {
  const parts = Object.fromEntries(
    formatter(zone)
      .formatToParts(date)
      .map(({ type, value }) => [type, value])
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function utcFromLocal(value: string, zone: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const nominal = Date.parse(`${value}Z`);
  if (!Number.isFinite(nominal)) return null;

  const candidates = [-1, 0, 1].map((day) => {
    const probe = nominal + day * 86_400_000;
    const offset =
      Date.parse(`${localDateTime(new Date(probe), zone)}Z`) - probe;
    return new Date(nominal - offset);
  });

  // Use the earlier instance when a local clock repeats at the end of DST.
  const valid = candidates.filter(
    (candidate) => localDateTime(candidate, zone) === value
  );
  return valid.length
    ? new Date(Math.min(...valid.map((date) => date.getTime())))
    : null;
}

export function observationFromQuery(
  query: Record<string, string | string[] | undefined>
): Observation | null {
  const { lat, lng, at, zone } = query;
  if (
    typeof lat !== 'string' ||
    !lat.trim() ||
    typeof lng !== 'string' ||
    !lng.trim() ||
    typeof at !== 'string' ||
    typeof zone !== 'string'
  )
    return null;

  const latitude = Number(lat);
  const longitude = Number(lng);
  const date = new Date(at);
  if (
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180 ||
    !Number.isFinite(date.getTime())
  )
    return null;

  try {
    formatter(zone);
  } catch {
    return null;
  }
  return { latitude, longitude, time: date.toISOString(), zone };
}

export function formatLocation({ latitude, longitude }: Location) {
  return `${Math.abs(latitude).toFixed(2)}° ${latitude < 0 ? 'S' : 'N'} · ${Math.abs(longitude).toFixed(2)}° ${longitude < 0 ? 'W' : 'E'}`;
}
