import { restoreAuthSession } from '../hooks/useAuthStore';

let preparation: Promise<void> | undefined;

export function prepareBrowserApi() {
  if (typeof window === 'undefined') return Promise.resolve();

  preparation ??= (async () => {
    try {
      if (process.env.NEXT_PUBLIC_ENABLE_MSW === 'true') {
        const { worker } = await import('../../mocks/browser');
        await worker.start();
      }
    } finally {
      restoreAuthSession();
    }
  })();

  return preparation;
}
