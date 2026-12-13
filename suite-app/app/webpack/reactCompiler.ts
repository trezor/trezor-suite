/* eslint-disable import/no-extraneous-dependencies -- build-time tooling belongs in devDependencies */
import type { PluginOptions } from 'babel-plugin-react-compiler';

/**
 * Shared React Compiler configuration for the webpack build, the Vite dev server, and the
 * frozen-reads gate (`reactCompilerFrozenReads.ts`), so CI checks the exact compilation options
 * that production builds ship.
 */
export const reactCompilerOptions: PluginOptions = {};

/**
 * Repo-root-relative source trees scanned by `yarn react-compiler:check` for web and desktop.
 * Non-runtime and mobile-only subdirectories (`e2e`, `storybook`, `desktop-app-main`, `generated`,
 * `test-utils`, `*-native`) are skipped inside `reactCompilerFrozenReads.ts`.
 */
export const REACT_COMPILER_SCAN_ROOTS: readonly string[] = [
    'suite-common',
    'packages/suite',
    'suite-app',
    'suite',
    'networks',
    'packages/components',
    'packages/product-components',
    'packages/react-utils',
    'packages/dependency-injection',
    'packages/lazy-loading',
    'packages/redux-utils',
];
