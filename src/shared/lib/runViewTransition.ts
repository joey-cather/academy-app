import { flushSync } from 'react-dom';

type TransitionKind = 'unlock-home' | 'unlock-method' | 'gallery-artwork';

let active: ViewTransition | undefined;

export function runViewTransition(kind: TransitionKind, update: () => void) {
  if (
    typeof document.startViewTransition !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    update();
    return;
  }

  const root = document.documentElement;
  root.dataset.academyTransition = kind;

  const transition = document.startViewTransition(() => flushSync(update));
  active = transition;
  void transition.ready.catch(() => {});

  function cleanup() {
    if (active !== transition) return;
    active = undefined;
    delete root.dataset.academyTransition;
  }

  void transition.finished.then(cleanup, cleanup);
}
