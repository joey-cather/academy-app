import { expect, test } from 'vitest';
import {
  artworkPositions,
  artworkY,
  corridorWidth,
  doors,
  lowerThreshold,
  nearbyArtwork,
  roomSize,
  upperThreshold,
  walkStep,
} from './floorPlan';

test('all five doors lead to their exhibitions and return to the same corridor door', () => {
  expect(doors).toHaveLength(5);
  expect(doors.at(-1)!.x).toBeLessThan(corridorWidth - 44);

  for (const { exhibition, x, north } of doors) {
    const doorway = north ? upperThreshold : lowerThreshold;
    const inward = north ? -12 : 12;
    const room = walkStep(
      { exhibition: null, position: { x, y: doorway - inward } },
      0,
      inward
    );
    expect(room.exhibition).toBe(exhibition);
    expect(nearbyArtwork(room)).toBeUndefined();

    const exit = walkStep(
      {
        exhibition,
        position: { x: roomSize.width / 2, y: lowerThreshold - 12 },
      },
      0,
      12
    );
    expect(exit.exhibition).toBeNull();
    expect(exit.position.x).toBe(x);
    expect(north ? exit.position.y > doorway : exit.position.y < doorway).toBe(
      true
    );
  }
});

test('each room has two or three individually reachable artworks', () => {
  for (const { exhibition } of doors) {
    const works = artworkPositions(exhibition);
    expect(works.length).toBeGreaterThanOrEqual(2);
    expect(works.length).toBeLessThanOrEqual(3);
    for (const { artwork, x } of works) {
      expect(nearbyArtwork({ exhibition, position: { x, y: artworkY } })).toBe(
        artwork
      );
    }
  }
});

test('blocks the outside wall and does not switch rooms outside the doorway', () => {
  const besideWall = { exhibition: null, position: { x: 90, y: 160 } };
  expect(walkStep(besideWall, 0, -12)).toBe(besideWall);

  const atThreshold = { exhibition: null, position: { x: 90, y: 176 } };
  expect(walkStep(atThreshold, 0, -12)).toEqual({
    exhibition: null,
    position: { x: 90, y: 164 },
  });
});
