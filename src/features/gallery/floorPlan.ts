import { artworks, type Artwork, type Position } from './exhibition';

export const roomSize = { width: 900, height: 520 };
export const entrance: Position = { x: 450, y: 453 };
export const artworkY = 174;
export type Direction = 'north' | 'south' | 'east' | 'west';

type Bounds = { x: number; y: number; width: number; height: number };
export const walkable: Bounds = { x: 34, y: 144, width: 832, height: 338 };

const roomLayout: { name: string; wallColor: string; artwork: Artwork }[] = [
  { name: '시모아강 전시실', wallColor: '#445a56', artwork: artworks[0] },
  { name: '물방앗간 전시실', wallColor: '#526650', artwork: artworks[1] },
  { name: '피키니 전시실', wallColor: '#5a4c58', artwork: artworks[2] },
];

const roomWidth = walkable.width / roomLayout.length;
const wallWidth = 12;
export const doorwayY = 345;
const doorwayHalfWidth = 43;

// Each entry in roomLayout adds a room off the same public corridor.
export const galleryRooms = roomLayout.map((room, index) => {
  const x = walkable.x + roomWidth * index;
  return { ...room, x, width: roomWidth, center: x + roomWidth / 2 };
});

export const partitions: Bounds[] = galleryRooms.flatMap(
  ({ x, center, width }, index) => {
    const edges: Bounds[] = [
      {
        x,
        y: doorwayY,
        width: center - doorwayHalfWidth - x,
        height: wallWidth,
      },
      {
        x: center + doorwayHalfWidth,
        y: doorwayY,
        width: x + width - center - doorwayHalfWidth,
        height: wallWidth,
      },
    ];

    if (index > 0) {
      edges.push({
        x: x - wallWidth / 2,
        y: walkable.y,
        width: wallWidth,
        height: doorwayY + wallWidth - walkable.y,
      });
    }
    return edges;
  }
);

export const furniture = [
  ...galleryRooms.map(({ x, width }) => ({
    kind: 'bench' as const,
    x: x + 24,
    y: 260,
    width: Math.min(84, width / 2 - 49),
    height: 31,
  })),
  { kind: 'plinth', x: 117, y: 405, width: 45, height: 30 },
  { kind: 'plinth', x: 738, y: 405, width: 45, height: 30 },
  { kind: 'plant', x: 56, y: 169, width: 26, height: 25 },
  { kind: 'plant', x: 818, y: 169, width: 26, height: 25 },
] as const;

const clearance = 10;
const obstacles = [...furniture, ...partitions];

export function canWalk({ x, y }: Position) {
  return (
    x >= walkable.x + clearance &&
    x <= walkable.x + walkable.width - clearance &&
    y >= walkable.y + clearance &&
    y <= walkable.y + walkable.height - clearance &&
    !obstacles.some(
      (item) =>
        x > item.x - clearance &&
        x < item.x + item.width + clearance &&
        y > item.y - clearance &&
        y < item.y + item.height + clearance
    )
  );
}

export function galleryAt({ x, y }: Position) {
  if (y >= doorwayY + wallWidth) return null;
  return (
    galleryRooms.find((room) => x >= room.x && x < room.x + room.width) ?? null
  );
}

export function nearbyArtwork(position: Position) {
  const room = galleryAt(position);
  if (
    room &&
    Math.hypot(room.center - position.x, artworkY - position.y) <= 48
  ) {
    return room.artwork;
  }
}

export function walkStep(start: Position, dx: number, dy: number): Position {
  const horizontal = { x: start.x + dx, y: start.y };
  const afterHorizontal = dx && canWalk(horizontal) ? horizontal : start;
  const vertical = { x: afterHorizontal.x, y: afterHorizontal.y + dy };
  return dy && canWalk(vertical) ? vertical : afterHorizontal;
}

export function positionStyle({ x, y }: Position) {
  return {
    left: `${(x / roomSize.width) * 100}%`,
    top: `${(y / roomSize.height) * 100}%`,
  };
}
