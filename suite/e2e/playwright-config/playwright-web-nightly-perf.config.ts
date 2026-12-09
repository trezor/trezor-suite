import { defineConfig } from '@playwright/test';

import { Model } from '@trezor/trezor-user-env-link';

import { baseConfig } from './playwright-base.config';
import { PlaywrightProjectBuilder } from './playwright-project-builder';
import type { PlaywrightProjectDefinition } from './playwright-project-builder';
import { tagsNightly } from './projectTags';
import { PlaywrightTarget } from '../support/testExtends/suiteTestOptions';

/*
 * Web Nightly perf config
 * Runs only the @perf tests, against the uninstrumented web-perf build: the main web nightly build
 * carries coverage counters, which would inflate every number, so it is not measured.
 */
const target = PlaywrightTarget.Web;
const perfTestsOf = (model: Model) => new RegExp(`^(?=.*@${model})(?=.*@perf\\b)`);
const definition: PlaywrightProjectDefinition[] = [
    Model.T3W1,
    Model.T3T1,
    Model.T3B1,
    Model.T2T1,
    Model.T1B1,
].map(model => ({ model, grep: perfTestsOf(model), currentsTags: tagsNightly }));

const config = defineConfig({
    ...baseConfig,
    projects: PlaywrightProjectBuilder.buildFromDefinitions(target, definition),
});

/* eslint-disable-next-line import/no-default-export */
export default config;
