import { expect, test } from 'vitest';
import {
  canWalk,
  doorwayY,
  galleryAt,
  galleryRooms,
  nearbyArtwork,
  walkStep,
} from './floorPlan';

test('uses the room configuration for both labels and artwork positions', () => {
  expect(galleryRooms).toHaveLength(3);
  expect(galleryAt({ x: 450, y: 453 })).toBeNull();

  for (const room of galleryRooms) {
    const inside = { x: room.center, y: 174 };
    expect(galleryAt(inside)?.name).toBe(room.name);
    expect(nearbyArtwork(inside)).toBe(room.artwork);
    expect(canWalk({ x: room.center, y: doorwayY + 6 })).toBe(true);
  }
});

test('allows a step through a doorway and blocks a step into its wall', () => {
  const atDoor = { x: 450, y: 367 };
  const atWall = { x: 390, y: 367 };
  expect(walkStep(atDoor, 0, -12)).toEqual({ x: 450, y: 355 });
  expect(walkStep(atWall, 0, -12)).toBe(atWall);
});

test('blocks an interior partition and the outside gallery wall', () => {
  const besidePartition = { x: 294, y: 230 };
  expect(walkStep(besidePartition, 12, 0)).toBe(besidePartition);
  const besideExterior = { x: 450, y: 158 };
  expect(walkStep(besideExterior, 0, -12)).toBe(besideExterior);
});
