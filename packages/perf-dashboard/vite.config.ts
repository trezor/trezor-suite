import { defineConfig } from 'vite';

/* eslint-disable-next-line import/no-default-export */
export default defineConfig({
    // Served from the store at <prefix>/dashboard/, next to the indexes it reads as `../index/…`.
    base: './',
    oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
});
