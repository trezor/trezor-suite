import { mock } from '@trezor/dependency-injection';

import type { StakingErrorReporter } from '../src';

export const mockStakingErrorReporter = (
    overrides: Partial<StakingErrorReporter> = {},
): StakingErrorReporter => ({
    captureMessage: mock<StakingErrorReporter['captureMessage']>(() => {}),
    captureException: mock<StakingErrorReporter['captureException']>(() => {}),
    ...overrides,
});
