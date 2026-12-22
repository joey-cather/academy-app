import type { Observation } from './observer';

type Coordinates = [longitude: number, latitude: number];
type Position = [x: number, y: number, z: number];
type Vector = { x: number; y: number; z: number };
type Horizontal = { altitude: number; azimuth: number };
type Body =
  'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn' | 'Moon' | 'Sun';

type Engine = {
  Observer: new (latitude: number, longitude: number, height: number) => object;
  Rotation_EQJ_HOR: (time: Date, observer: object) => object;
  VectorFromSphere: (
    sphere: { lon: number; lat: number; dist: number },
    time: Date
  ) => Vector;
  RotateVector: (rotation: object, vector: Vector) => Vector;
  Equator: (
    body: Body,
    time: Date,
    observer: object,
    ofDate: boolean,
    aberration: boolean
  ) => { ra: number; dec: number };
  Horizon: (
    time: Date,
    observer: object,
    ra: number,
    dec: number,
    refraction: 'normal'
  ) => Horizontal;
};

type Feature<T, P = object> = {
  id: string;
  geometry: { coordinates: T };
  properties: P;
};
type Catalog = {
  stars: Feature<Coordinates, { mag: number }>[];
  lines: Feature<Coordinates[][]>[];
  names: Feature<Coordinates, { name: string; ko?: string; rank?: number }>[];
};

export type Sky = {
  stars: { position: Position; magnitude: number }[];
  lines: Position[];
  labels: { position: Position; name: string }[];
  bodies: ({ name: string; color: string; position: Position } & Horizontal)[];
  sunAltitude: number;
};

const bodies: { id: Exclude<Body, 'Sun'>; name: string; color: string }[] = [
  { id: 'Mercury', name: '수성', color: '#d9d5cf' },
  { id: 'Venus', name: '금성', color: '#ffe2a4' },
  { id: 'Mars', name: '화성', color: '#ff9a85' },
  { id: 'Jupiter', name: '목성', color: '#ffc092' },
  { id: 'Saturn', name: '토성', color: '#ffdc94' },
  { id: 'Moon', name: '달', color: '#f1f5ff' },
];

const koreanNames: Record<string, string> = {
  Ori: '오리온자리',
  UMa: '큰곰자리',
  UMi: '작은곰자리',
  Cas: '카시오페이아자리',
  Cru: '남십자자리',
  Sco: '전갈자리',
  Cyg: '백조자리',
  Lyr: '거문고자리',
  Aql: '독수리자리',
  Peg: '페가수스자리',
  And: '안드로메다자리',
  Tau: '황소자리',
  Gem: '쌍둥이자리',
  Leo: '사자자리',
  Vir: '처녀자리',
  Sgr: '궁수자리',
  CMa: '큰개자리',
  CMi: '작은개자리',
  Cen: '센타우루스자리',
  Car: '용골자리',
};

const catalogUrl = 'https://cdn.jsdelivr.net/npm/d3-celestial@0.7.35/data';
const engineUrl =
  'https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/esm/astronomy.js';
let resources: Promise<[Engine, Catalog]> | undefined;

async function readFeatures<T>(name: string): Promise<T[]> {
  const response = await fetch(`${catalogUrl}/${name}.json`);
  if (!response.ok) throw new Error('별자리 데이터를 불러오지 못했어요.');
  const data = await response.json();
  if (!Array.isArray(data.features))
    throw new Error('별자리 데이터를 읽지 못했어요.');
  return data.features;
}

function loadResources() {
  resources ??= Promise.all([
    import(
      /* webpackIgnore: true */ /* turbopackIgnore: true */ engineUrl
    ) as Promise<Engine>,
    Promise.all([
      readFeatures<Catalog['stars'][number]>('stars.6'),
      readFeatures<Catalog['lines'][number]>('constellations.lines'),
      readFeatures<Catalog['names'][number]>('constellations'),
    ]).then(([stars, lines, names]) => ({ stars, lines, names })),
  ]).catch((error) => {
    resources = undefined;
    throw error;
  });

  return resources;
}

function skyPosition({ altitude, azimuth }: Horizontal): Position {
  const elevation = (altitude * Math.PI) / 180;
  const bearing = (azimuth * Math.PI) / 180;
  return [
    Math.sin(bearing) * Math.cos(elevation),
    Math.sin(elevation),
    -Math.cos(bearing) * Math.cos(elevation),
  ];
}

export async function calculateSky(observation: Observation): Promise<Sky> {
  const [astronomy, catalog] = await loadResources();
  return buildSky(observation, astronomy, catalog);
}

export function buildSky(
  observation: Observation,
  astronomy: Engine,
  catalog: Catalog
): Sky {
  const time = new Date(observation.time);
  const observer = new astronomy.Observer(
    observation.latitude,
    observation.longitude,
    0
  );
  const rotation = astronomy.Rotation_EQJ_HOR(time, observer);

  function position([lon, lat]: Coordinates): Position {
    const vector = astronomy.VectorFromSphere({ lon, lat, dist: 1 }, time);
    const { x, y, z } = astronomy.RotateVector(rotation, vector);
    // Astronomy Engine uses north, west, zenith. Three.js uses east, up, south here.
    return [-y, z, -x];
  }

  function horizon(body: Body) {
    const { ra, dec } = astronomy.Equator(body, time, observer, true, true);
    return astronomy.Horizon(time, observer, ra, dec, 'normal');
  }

  const stars = catalog.stars.flatMap(({ geometry, properties }) => {
    const point = position(geometry.coordinates);
    return point[1] > 0 ? [{ position: point, magnitude: properties.mag }] : [];
  });

  const lines: Position[] = [];
  const visible = new Set<string>();

  for (const { id, geometry } of catalog.lines) {
    for (const path of geometry.coordinates) {
      const points = path.map(position);
      for (let index = 1; index < points.length; index++) {
        const from = points[index - 1];
        const to = points[index];
        if (from[1] >= 0 && to[1] >= 0) {
          lines.push(from, to);
          visible.add(id);
        }
      }
    }
  }

  const labels = catalog.names.flatMap(({ id, geometry, properties }) => {
    if (!visible.has(id)) return [];
    const point = position(geometry.coordinates);
    if (point[1] <= 0) return [];
    return [
      {
        position: point,
        name: koreanNames[id] ?? properties.ko ?? properties.name ?? id,
      },
    ];
  });

  return {
    stars,
    lines,
    labels,
    sunAltitude: horizon('Sun').altitude,
    bodies: bodies.flatMap(({ id, name, color }) => {
      const horizontal = horizon(id);
      return horizontal.altitude >= 0
        ? [{ ...horizontal, name, color, position: skyPosition(horizontal) }]
        : [];
    }),
  };
}

export function compass(azimuth: number) {
  return ['북', '북동', '동', '남동', '남', '남서', '서', '북서'][
    Math.round((((azimuth % 360) + 360) % 360) / 45) % 8
  ];
}
