import type { Sky } from './astronomy';
import type { Location } from './observer';

type GlobeScene = {
  dispose(): void;
};
type SkyScene = {
  update(sky: Sky): void;
  lookAt(azimuth: number, altitude: number): void;
  dispose(): void;
};
type SceneModule = {
  createGlobe(
    container: HTMLElement,
    select: (location: Location) => void,
    textureError: () => void
  ): GlobeScene;
  createSky(container: HTMLElement, select: (name: string) => void): SkyScene;
};

export async function loadScenes() {
  const url = '/sky-observer/scenes.js';
  return (await import(
    /* webpackIgnore: true */ /* turbopackIgnore: true */ url
  )) as SceneModule;
}
