export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://academy-app-deploy.vercel.app'
).replace(/\/$/, '');

export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
