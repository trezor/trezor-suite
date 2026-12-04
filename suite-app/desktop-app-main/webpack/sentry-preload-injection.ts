/**
 * Stands in for @sentry/electron's PreloadInjection integration, which src/libs/sentry.ts drops.
 * Its ESM build would put the build machine's path (import.meta.url) into app.js.
 */
export const preloadInjectionIntegration = () => ({ name: 'PreloadInjection' });
