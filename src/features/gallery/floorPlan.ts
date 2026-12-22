import { exhibitions, type Position } from './exhibition';

export const roomSize = { width: 900, height: 520 };
export const entrance: Position = { x: 90, y: 320 };
export const artworkY = 174;
export type Direction = 'north' | 'south' | 'east' | 'west';

export type Exhibition = (typeof exhibitions)[number];

export const doors = exhibitions.map((exhibition, index) => ({
  exhibition,
  x: 210 + index * 210,
  north: index % 2 === 0,
}));

export const corridorWidth = Math.max(
  roomSize.width,
  (doors.at(-1)?.x ?? 0) + 210
);
export const doorWidth = 112;
export const upperThreshold = 170;
export const lowerThreshold = 462;
const roomDoorX = roomSize.width / 2;

export const roomBenches = [
  { x: 114, y: 296, width: 94, height: 30 },
  { x: 692, y: 296, width: 94, height: 30 },
];

export type Location = {
  exhibition: Exhibition | null;
  position: Position;
};

export const startingLocation: Location = {
  exhibition: null,
  position: entrance,
};

export function artworkPositions(exhibition: Exhibition) {
  return exhibition.artworks.map((artwork, index) => ({
    artwork,
    x: ((index + 1) * roomSize.width) / (exhibition.artworks.length + 1),
  }));
}

export function nearbyArtwork({ exhibition, position }: Location) {
  if (!exhibition) return;
  return artworkPositions(exhibition).find(
    ({ x }) => Math.hypot(x - position.x, artworkY - position.y) <= 56
  )?.artwork;
}

function canWalk({ x, y }: Position, exhibition: Exhibition | null) {
  const width = exhibition ? roomSize.width : corridorWidth;
  const clearance = 10;
  return (
    x >= 44 &&
    x <= width - 44 &&
    y >= 154 &&
    y <= 472 &&
    (!exhibition ||
      !roomBenches.some(
        (bench) =>
          x > bench.x - clearance &&
          x < bench.x + bench.width + clearance &&
          y > bench.y - clearance &&
          y < bench.y + bench.height + clearance
      ))
  );
}

function atDoor(x: number, center: number) {
  return Math.abs(x - center) <= doorWidth / 2 - 10;
}

export function walkStep(location: Location, dx: number, dy: number): Location {
  const { position, exhibition } = location;
  const horizontal = { x: position.x + dx, y: position.y };
  const afterHorizontal =
    dx && canWalk(horizontal, exhibition) ? horizontal : position;
  const vertical = { x: afterHorizontal.x, y: afterHorizontal.y + dy };
  const next = dy && canWalk(vertical, exhibition) ? vertical : afterHorizontal;

  if (next === position) return location;

  if (exhibition && next.y >= lowerThreshold && atDoor(next.x, roomDoorX)) {
    const door = doors.find(({ exhibition: room }) => room === exhibition);
    if (door) {
      return {
        exhibition: null,
        position: {
          x: door.x,
          y: door.north ? upperThreshold + 44 : lowerThreshold - 44,
        },
      };
    }
  }

  if (!exhibition) {
    const door = doors.find(
      ({ x, north }) =>
        atDoor(next.x, x) &&
        (north ? next.y <= upperThreshold : next.y >= lowerThreshold)
    );
    if (door) {
      return {
        exhibition: door.exhibition,
        position: { x: roomDoorX, y: 420 },
      };
    }
  }

  return { exhibition, position: next };
}

export function positionStyle({ x, y }: Position, width = roomSize.width) {
  return {
    left: `${(x / width) * 100}%`,
    top: `${(y / roomSize.height) * 100}%`,
  };
}
