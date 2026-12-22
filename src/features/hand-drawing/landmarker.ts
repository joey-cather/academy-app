const assets = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35';
const modelAssetPath =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export type Point = { x: number; y: number };
type Landmarker = {
  detectForVideo(
    video: HTMLVideoElement,
    timestamp: number
  ): { landmarks: Point[][] };
  close(): void;
};
type VisionModule = {
  FilesetResolver: { forVisionTasks(path: string): Promise<unknown> };
  HandLandmarker: {
    createFromOptions(
      files: unknown,
      options: {
        baseOptions: { modelAssetPath: string; delegate: 'GPU' | 'CPU' };
        runningMode: 'VIDEO';
        numHands: number;
      }
    ): Promise<Landmarker>;
  };
};

export async function loadHandLandmarker() {
  const url = `${assets}/vision_bundle.mjs`;
  const { FilesetResolver, HandLandmarker } = (await import(
    /* webpackIgnore: true */ /* turbopackIgnore: true */ url
  )) as VisionModule;
  const files = await FilesetResolver.forVisionTasks(`${assets}/wasm`);
  const create = (delegate: 'GPU' | 'CPU') =>
    HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath, delegate },
      runningMode: 'VIDEO',
      numHands: 1,
    });

  try {
    return await create('GPU');
  } catch {
    return create('CPU');
  }
}
