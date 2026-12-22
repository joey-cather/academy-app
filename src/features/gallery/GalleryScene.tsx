'use client';

import { useLayoutEffect, useRef } from 'react';
import {
  artworkPositions,
  doors,
  doorWidth,
  roomBenches,
  roomSize,
  type Direction,
  type Exhibition,
} from './floorPlan';
import styles from './GalleryRoom.module.css';

const tile = 22;
const floorColors = ['#b7a385', '#bca98b', '#c3af91', '#c6b396'];

function paintFloor(
  context: CanvasRenderingContext2D,
  sceneWidth: number,
  exhibition: Exhibition | null
) {
  function rect(color: string, x: number, y: number, w: number, h: number) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }

  rect('#172322', 0, 0, sceneWidth, roomSize.height);
  const x = 34;
  const y = 144;
  const width = sceneWidth - 68;
  const height = 338;
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();

  for (let row = 0; row <= height / tile; row++) {
    for (let column = 0; column <= width / tile; column++) {
      const left = x + column * tile;
      const top = y + row * tile;
      rect(
        floorColors[
          (row * 7 + column * 3 + Math.floor(column / 3)) % floorColors.length
        ],
        left,
        top,
        tile,
        tile
      );
      rect('#ad997c', left, top + tile - 1, tile, 1);
      rect('#ccbb9f', left, top, 1, tile);
    }
  }

  const lights = exhibition ? artworkPositions(exhibition) : doors;
  for (const { x: center } of lights) {
    const glow = context.createRadialGradient(
      center,
      y + 13,
      0,
      center,
      y + 13,
      113
    );
    glow.addColorStop(0, 'rgba(255, 239, 201, 0.58)');
    glow.addColorStop(1, 'rgba(255, 239, 201, 0)');
    context.fillStyle = glow;
    context.fillRect(center - 113, y, 226, 120);
  }
  context.restore();

  rect('#394748', 24, 33, sceneWidth - 48, 119);
  rect(exhibition?.color ?? '#445a56', 34, 44, width, 89);
  rect('#627265', 24, 33, sceneWidth - 48, 4);
  rect('#203331', 24, 137, sceneWidth - 48, 15);
  rect('#102b28', 24, 146, sceneWidth - 48, 7);
  rect('#43544d', 24, 153, 10, 334);
  rect('#43544d', sceneWidth - 34, 153, 10, 334);
  rect('#384b47', 24, 482, sceneWidth - 48, 9);
  rect('#6d7a68', 24, 482, sceneWidth - 48, 2);

  function paintDoor(center: number, north: boolean, color: string) {
    const left = center - doorWidth / 2;
    const top = north ? 66 : 459;
    const height = north ? 88 : 32;
    rect('#a4936f', left, top, doorWidth, height);
    rect(color, left + 6, top + 6, doorWidth - 12, height - 10);
    rect('#263230', left + 13, top + 11, doorWidth - 26, height - 15);
    rect('#beaa83', left + 3, north ? 151 : 481, doorWidth - 6, 5);
  }

  if (exhibition) {
    paintDoor(sceneWidth / 2, false, exhibition.color);
    for (const { x: center } of lights) {
      rect('#b49b70', center - 8, 36, 16, 3);
      rect('#e9d2a1', center - 5, 39, 10, 2);
    }
    for (const { x: left, y: top, width: wide, height: high } of roomBenches) {
      rect('rgba(28, 30, 23, .22)', left + 5, top + 8, wide, high);
      rect('#765438', left, top, wide, high - 5);
      for (let line = 3; line < high - 5; line += 6) {
        rect('#a37c53', left + 3, top + line, wide - 6, 4);
      }
      rect('#392f25', left + 6, top + high - 4, 10, 6);
      rect('#392f25', left + wide - 16, top + high - 4, 10, 6);
    }
  } else {
    for (const door of doors) {
      paintDoor(door.x, door.north, door.exhibition.color);
    }
    rect('#8d775b', 68, 271, sceneWidth - 136, 96);
    rect('#6e7a69', 72, 275, sceneWidth - 144, 88);
    rect('#c3ac7b', 72, 281, sceneWidth - 144, 2);
    rect('#c3ac7b', 72, 355, sceneWidth - 144, 2);
  }
}

export default function GalleryScene({
  width,
  exhibition,
}: {
  width: number;
  exhibition: Exhibition | null;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    context.setTransform(0.5, 0, 0, 0.5, 0, 0);
    paintFloor(context, width, exhibition);
  }, [width, exhibition]);

  return (
    <canvas
      ref={canvas}
      width={width / 2}
      height={roomSize.height / 2}
      className={styles.map}
      aria-hidden="true"
    />
  );
}

export function Avatar({
  color,
  direction = 'south',
  walking = false,
}: {
  color: string;
  direction?: Direction;
  walking?: boolean;
}) {
  const backwards = direction === 'north';
  const side = direction === 'east' || direction === 'west';
  return (
    <span
      className={styles.sprite}
      style={{ color }}
      data-direction={direction}
      data-walking={walking}
    >
      <span className={styles.shadow} />
      <span className={styles.legs}>
        <span />
        <span />
      </span>
      <span className={styles.body} />
      <span className={styles.hair} />
      {!backwards && <span className={styles.face} data-side={side} />}
    </span>
  );
}
