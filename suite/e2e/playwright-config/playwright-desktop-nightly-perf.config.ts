import { PlaywrightTestOptions, PlaywrightWorkerOptions, defineConfig } from '@playwright/test';

import { Model } from '@trezor/trezor-user-env-link';

import { nightlyDesktopModels } from './nightlyModels';
import { baseConfig } from './playwright-base.config';
import { PlaywrightProjectBuilder } from './playwright-project-builder';
import type { PlaywrightProjectDefinition } from './playwright-project-builder';
import { tagsNightly } from './projectTags';
import { PlaywrightTarget, SuiteTestOptions } from '../support/testExtends/suiteTestOptions';

/*
 * Desktop Nightly perf config
 * Runs only the @perf tests, without Lighthouse, so develop records the same untraced numbers a pull
 * request does. The main nightly traces them with Lighthouse, which inflates in-page metrics.
 */
const target = PlaywrightTarget.Desktop;
const perfTestsOf = (model: Model) => new RegExp(`^(?=.*@${model})(?=.*@perf)`);
const definition: PlaywrightProjectDefinition[] = nightlyDesktopModels.map(model => ({
    model,
    grep: perfTestsOf(model),
    currentsTags: tagsNightly,
}));

const config = defineConfig<SuiteTestOptions & PlaywrightTestOptions, PlaywrightWorkerOptions>({
    ...baseConfig,
    // One sample swings too much to judge a pull request against. Each repeat is a fresh app: a
    // measured interaction such as adding a wallet cannot run twice in one test.
    repeatEach: 3,
    // One retry, not the CI default of two: a broken night then runs 3 × 2 per test on one runner
    // rather than 3 × 3, which would outrun the job's timeout and lose every sample with the upload.
    retries: 1,
    projects: PlaywrightProjectBuilder.buildFromDefinitions(target, definition),
});

/* eslint-disable-next-line import/no-default-export */
export default config;
