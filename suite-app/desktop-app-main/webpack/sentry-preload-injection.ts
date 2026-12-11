/**
 * Stands in for @sentry/electron's PreloadInjection integration, which src/libs/sentry.ts drops.
 * Its ESM build would inline the build machine's path via import.meta.url into app.js.
 */
export const preloadInjectionIntegration = () => ({ name: 'PreloadInjection' });
