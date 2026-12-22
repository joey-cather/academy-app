'use client';

import { useEffect, useRef, useState } from 'react';
import { isPinching, projectHand } from './geometry';
import { loadHandLandmarker, type Point } from './landmarker';

const WIDTH = 960;
const HEIGHT = 720;
const CONNECTIONS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
];

type Phase = 'idle' | 'camera' | 'model' | 'active';
type Session = {
  stream?: MediaStream;
  model?: Awaited<ReturnType<typeof loadHandLandmarker>>;
  frame?: number;
};

function stopStream(stream: MediaStream | undefined) {
  stream?.getTracks().forEach((track) => track.stop());
}

function cleanup(session: Session | null) {
  if (!session) return;
  if (session.frame !== undefined) cancelAnimationFrame(session.frame);
  stopStream(session.stream);
  session.model?.close();
}

function drawHand(
  context: CanvasRenderingContext2D,
  points: Point[],
  pinching: boolean
) {
  context.beginPath();
  for (const [from, to] of CONNECTIONS) {
    context.moveTo(points[from].x, points[from].y);
    context.lineTo(points[to].x, points[to].y);
  }
  context.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  context.lineWidth = 3;
  context.stroke();

  context.fillStyle = '#fff';
  for (const point of points) {
    context.beginPath();
    context.arc(point.x, point.y, 4, 0, 2 * Math.PI);
    context.fill();
  }

  context.beginPath();
  context.arc(points[8].x, points[8].y, 12, 0, 2 * Math.PI);
  context.strokeStyle = '#5eead4';
  context.lineWidth = 4;
  context.stroke();
  if (pinching) {
    context.fillStyle = '#5eead4';
    context.fill();
  }
}

export default function HandDrawing() {
  const video = useRef<HTMLVideoElement>(null);
  const handCanvas = useRef<HTMLCanvasElement>(null);
  const inkCanvas = useRef<HTMLCanvasElement>(null);
  const session = useRef<Session | null>(null);
  const previous = useRef<Point | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [tracking, setTracking] = useState<'missing' | 'ready' | 'drawing'>(
    'missing'
  );
  const [error, setError] = useState('');

  useEffect(
    () => () => {
      const current = session.current;
      session.current = null;
      cleanup(current);
    },
    []
  );

  function stop() {
    const current = session.current;
    session.current = null;
    cleanup(current);
    if (video.current) video.current.srcObject = null;
    handCanvas.current?.getContext('2d')?.clearRect(0, 0, WIDTH, HEIGHT);
    previous.current = null;
    setTracking('missing');
    setPhase('idle');
  }

  async function start() {
    const player = video.current;
    const overlay = handCanvas.current?.getContext('2d');
    const ink = inkCanvas.current?.getContext('2d');
    if (session.current || !player || !overlay || !ink) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        '카메라를 사용할 수 있는 브라우저에서 HTTPS 주소로 열어 주세요.'
      );
      return;
    }

    const current: Session = {};
    session.current = current;
    setError('');
    setPhase('camera');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 960 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (session.current !== current) {
        stopStream(stream);
        return;
      }
      current.stream = stream;
      player.srcObject = stream;
      await player.play();
      if (session.current !== current) return;

      setPhase('model');
      const model = await loadHandLandmarker();
      if (session.current !== current) {
        model.close();
        return;
      }
      current.model = model;

      let frameTime = 0;
      let videoTime = -1;
      let state: typeof tracking = 'missing';
      let pinching = false;
      ink.lineCap = 'round';
      ink.lineJoin = 'round';
      ink.lineWidth = 7;
      ink.strokeStyle = '#5eead4';
      ink.fillStyle = '#5eead4';

      function frame(now: number) {
        if (!player || !overlay || !ink || session.current !== current) return;
        if (
          now - frameTime >= 1000 / 30 &&
          player.currentTime !== videoTime &&
          player.videoWidth &&
          player.videoHeight
        ) {
          frameTime = now;
          videoTime = player.currentTime;
          let tracked: Point[] | undefined;
          try {
            [tracked] = model.detectForVideo(player, now).landmarks;
          } catch {
            stop();
            setError('손 추적이 중단됐어요. 카메라를 다시 켜 주세요.');
            return;
          }

          overlay.clearRect(0, 0, WIDTH, HEIGHT);
          let next: typeof tracking = 'missing';
          if (tracked?.length === 21) {
            const points = projectHand(
              tracked,
              player.videoWidth,
              player.videoHeight,
              WIDTH,
              HEIGHT
            );
            pinching = isPinching(points, pinching);
            drawHand(overlay, points, pinching);
            next = pinching ? 'drawing' : 'ready';
            if (pinching) {
              const tip = points[8];
              ink.beginPath();
              if (previous.current) {
                ink.moveTo(previous.current.x, previous.current.y);
                ink.lineTo(tip.x, tip.y);
                ink.stroke();
              } else {
                ink.arc(tip.x, tip.y, ink.lineWidth / 2, 0, 2 * Math.PI);
                ink.fill();
              }
              previous.current = tip;
            }
          } else {
            pinching = false;
          }
          if (!pinching) previous.current = null;
          if (state !== next) {
            state = next;
            setTracking(next);
          }
        }
        current.frame = requestAnimationFrame(frame);
      }

      setPhase('active');
      current.frame = requestAnimationFrame(frame);
    } catch (failure) {
      if (session.current !== current) return;
      stop();
      setError(
        failure instanceof DOMException && failure.name === 'NotAllowedError'
          ? '브라우저에서 카메라 권한을 허용해 주세요.'
          : current.stream
            ? '손 추적을 준비하지 못했어요. 연결을 확인하고 다시 시도해 주세요.'
            : '카메라를 열지 못했어요. 기기 연결 상태를 확인해 주세요.'
      );
    }
  }

  const status =
    phase === 'camera'
      ? '카메라를 여는 중…'
      : phase === 'model'
        ? '손 추적 모델을 준비하는 중…'
        : phase === 'active'
          ? {
              missing: '손을 화면에 보여주세요.',
              ready: '엄지와 검지를 붙이면 그려요.',
              drawing: '그리는 중',
            }[tracking]
          : '';

  return (
    <div className="grid gap-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-zinc-950">
        <video
          ref={video}
          muted
          playsInline
          className="absolute inset-0 size-full -scale-x-100 object-cover"
        />
        <canvas
          ref={inkCanvas}
          width={WIDTH}
          height={HEIGHT}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full"
        />
        <canvas
          ref={handCanvas}
          width={WIDTH}
          height={HEIGHT}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={phase === 'idle' ? start : stop}
          className="min-h-11 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
        >
          {phase === 'idle' ? '카메라 켜기' : '카메라 끄기'}
        </button>
        <button
          type="button"
          onClick={() => {
            inkCanvas.current?.getContext('2d')?.clearRect(0, 0, WIDTH, HEIGHT);
            previous.current = null;
          }}
          className="min-h-11 rounded-lg border border-zinc-300 px-4 text-sm font-semibold dark:border-zinc-700"
        >
          지우기
        </button>
        <p role="status" className="text-sm text-zinc-600 dark:text-zinc-300">
          {status}
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
