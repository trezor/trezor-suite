import { mock } from '@trezor/dependency-injection';

import type { StakingDeviceAccess } from '../src/createStakingDeviceAccess';

export const MOCK_STAKING_DEVICE_CALL_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

type RunMock = (
    attemptId: string,
    callback: (callId: string) => Promise<unknown>,
) => Promise<unknown>;

// A jest mock cannot carry the generic `run<T>` signature, so the mock is typed once at this
// boundary.
export const mockStakingDeviceAccessRun = (
    implementation: RunMock = (_attemptId, callback) => callback(MOCK_STAKING_DEVICE_CALL_ID),
) => mock<RunMock>(implementation) as StakingDeviceAccess['run'];

export const mockStakingDeviceAccess = (
    overrides: Partial<StakingDeviceAccess> = {},
): StakingDeviceAccess => ({
    run: mockStakingDeviceAccessRun(),
    cancel: mock<StakingDeviceAccess['cancel']>(() => {}),
    ...overrides,
});
