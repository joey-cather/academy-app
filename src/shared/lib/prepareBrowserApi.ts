import { restoreAuthSession } from '../hooks/useAuthStore';

let preparation: Promise<void> | undefined;

export function prepareBrowserApi() {
  if (typeof window === 'undefined') return Promise.resolve();

  preparation ??= (async () => {
    try {
      if (process.env.NEXT_PUBLIC_ENABLE_MSW === 'true') {
        const { worker } = await import('../../mocks/browser');
        await worker.start({
          onUnhandledRequest(request, print) {
            const url = new URL(request.url);
            if (
              url.origin !== window.location.origin ||
              url.pathname !== '/api/push-demo'
            ) {
              print.warning();
            }
          },
        });
      }
    } finally {
      restoreAuthSession();
    }
  })();

  return preparation;
}
