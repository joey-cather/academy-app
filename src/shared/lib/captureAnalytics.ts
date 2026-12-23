type AnalyticsEvent =
  | { name: 'unlock_attempted' | 'unlock_succeeded'; method: 'pin' | 'pattern' }
  | { name: 'menu_clicked'; menu: string };

const token = process.env.NEXT_PUBLIC_POSTHOG_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';

async function initAnalytics(projectToken: string) {
  const { default: posthog } = await import('posthog-js');
  const distinctId = localStorage.getItem('academy-analytics-visitor');

  posthog.init(projectToken, {
    api_host: host,
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    disable_session_recording: true,
    disable_surveys: true,
    advanced_disable_feature_flags: true,
    person_profiles: 'never',
    persistence: 'localStorage',
    bootstrap: distinctId ? { distinctID: distinctId } : undefined,
  });

  return posthog;
}

let analytics: ReturnType<typeof initAnalytics> | undefined;

export async function captureAnalytics({
  name,
  ...properties
}: AnalyticsEvent) {
  if (!token || typeof window === 'undefined') return;

  try {
    analytics ??= initAnalytics(token);
    const posthog = await analytics;
    posthog.capture(name, {
      ...properties,
      environment:
        process.env.NEXT_PUBLIC_POSTHOG_ENVIRONMENT ?? process.env.NODE_ENV,
    });
  } catch {
    // Analytics failures do not affect navigation or unlocking.
    analytics = undefined;
  }
}
