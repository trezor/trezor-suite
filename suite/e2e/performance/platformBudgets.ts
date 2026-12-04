import type { Baselines, Limits } from '@trezor/perf-e2e';

import { BASELINES, LIMITS } from './budgets';
import { PlaywrightTarget } from '../support/testExtends/suiteTestOptions';

/**
 * A project's `target` option. Playwright's own types for `use` do not know our options, and a
 * project that leaves it out runs on web, the option's default in `suiteBaseFixture`.
 */
export const targetOf = (use: object | undefined): PlaywrightTarget =>
    (use as { target?: PlaywrightTarget } | undefined)?.target ?? PlaywrightTarget.Web;

/**
 * `budgets.ts` was recorded on desktop, and its keys name no platform. Web has no numbers of its own
 * yet, so it is measured against none: reported, never over a limit, never pasted into that file.
 * Not in `budgets.ts` itself, which the end-of-run paste replaces whole.
 */
const BUDGETS_BY_TARGET: Record<PlaywrightTarget, { baselines: Baselines; limits: Limits }> = {
    [PlaywrightTarget.Desktop]: { baselines: BASELINES, limits: LIMITS },
    [PlaywrightTarget.Web]: { baselines: {}, limits: {} },
};

export const budgetsFor = (target: PlaywrightTarget) => BUDGETS_BY_TARGET[target];
