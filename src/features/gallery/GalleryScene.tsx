'use client';

import { useEffect, useRef } from 'react';
import {
  doorwayY,
  furniture,
  galleryRooms,
  partitions,
  roomSize,
  walkable,
  type Direction,
} from './floorPlan';
import styles from './GalleryRoom.module.css';

const tile = 22;
const floorColors = ['#b7a385', '#bca98b', '#c3af91', '#c6b396'];

function paintFloor(context: CanvasRenderingContext2D) {
  function rect(color: string, x: number, y: number, w: number, h: number) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }

  rect('#172322', 0, 0, roomSize.width, roomSize.height);
  const { x, y, width, height } = walkable;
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

  for (const { center } of galleryRooms) {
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

  rect('#394748', 24, 33, 852, 119);
  rect('#627265', 24, 33, 852, 4);
  rect('#203331', 24, 137, 852, 15);
  rect('#102b28', 24, 146, 852, 7);

  for (const room of galleryRooms) {
    rect(room.wallColor, room.x + 8, 44, room.width - 16, 89);
    rect('#b49b70', room.center - 8, 36, 16, 3);
    rect('#e9d2a1', room.center - 5, 39, 10, 2);
    rect('#786b5a', room.center - 43, doorwayY, 86, 12);
    rect('#a7997b', room.center - 40, doorwayY + 2, 80, 8);
    rect('#293d39', room.x - 4, 48, 8, 105);
  }

  for (const wall of partitions) {
    rect(
      'rgba(27, 38, 32, .2)',
      wall.x + 3,
      wall.y + 4,
      wall.width,
      wall.height
    );
    rect('#263d37', wall.x, wall.y, wall.width, wall.height);
    rect('#617468', wall.x, wall.y, wall.width, 3);
  }

  rect('#43544d', 24, 153, 10, 334);
  rect('#43544d', 866, 153, 10, 334);
  rect('#384b47', 24, 482, 852, 9);
  rect('#6d7a68', 24, 482, 852, 2);
  rect('#7a6853', 399, 479, 102, 12);
  rect('#bfa17a', 401, 480, 98, 2);
  rect('#746b53', 413, 461, 74, 21);
  rect('#90816a', 416, 464, 68, 15);
  for (let line = 420; line < 480; line += 6) rect('#81725b', line, 465, 1, 13);

  for (const item of furniture) {
    const { x: left, y: top, width: wide, height: high, kind } = item;
    rect('rgba(28, 30, 23, .22)', left + 5, top + 8, wide, high);
    if (kind === 'bench') {
      rect('#5a432f', left + 1, top + 1, wide - 2, high);
      rect('#765438', left, top, wide, high - 5);
      for (let line = 3; line < high - 5; line += 6) {
        rect('#a37c53', left + 3, top + line, wide - 6, 4);
      }
      rect('#392f25', left + 6, top + high - 4, 10, 6);
      rect('#392f25', left + wide - 16, top + high - 4, 10, 6);
    } else if (kind === 'plinth') {
      rect('#918470', left, top, wide, high);
      rect('#dad1b9', left + 2, top + 2, wide - 4, high - 8);
      rect('#ad9c83', left + 10, top + 11, wide - 20, 12);
      rect('#778a7f', left + 14, top + 6, wide - 28, 13);
      rect('#a8b8a4', left + 17, top + 3, wide - 34, 5);
    } else {
      rect('#725943', left + 5, top + 13, wide - 10, high - 12);
      rect('#3f5941', left, top + 2, wide, 13);
      rect('#52774e', left + 5, top - 4, wide - 10, 15);
      rect('#789264', left + 9, top - 3, 8, 9);
    }
  }
}

export default function GalleryScene() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    context.setTransform(0.5, 0, 0, 0.5, 0, 0);
    paintFloor(context);
  }, []);

  return (
    <canvas
      ref={canvas}
      width={roomSize.width / 2}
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
