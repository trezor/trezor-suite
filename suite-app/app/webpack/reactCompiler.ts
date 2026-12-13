/* eslint-disable import/no-extraneous-dependencies -- build-time tooling belongs in devDependencies */
import type { PluginOptions } from 'babel-plugin-react-compiler';

/**
 * Shared React Compiler configuration for the webpack build, the Vite dev server, and the
 * frozen-reads gate (`reactCompilerFrozenReads.ts`), so CI checks the exact compilation options
 * that production builds ship.
 */
export const reactCompilerOptions = {} satisfies PluginOptions;

/**
 * Top-level monorepo roots scanned by `yarn react-compiler:check` for web and desktop.
 * Any new workspace added under these roots is scanned automatically; only non-runtime
 * subdirectories and standalone non-Suite apps with separate build pipelines are skipped inside
 * `reactCompilerFrozenReads.ts`.
 */
export const REACT_COMPILER_SCAN_ROOTS: readonly string[] = [
    'suite-common',
    'suite-app',
    'suite',
    'networks',
    'packages',
];
