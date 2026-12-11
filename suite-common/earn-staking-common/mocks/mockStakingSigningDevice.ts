import { asDeviceUniquePath } from '@trezor/connect-common';

import type { SignStepParams, StakingDeviceCall, StakingSigningDevice } from '../src';

export const mockStakingSigningDevice = (
    overrides: Partial<StakingSigningDevice> = {},
): StakingSigningDevice => ({
    path: asDeviceUniquePath('1'),
    instance: 0,
    state: { staticSessionId: 'mock-static-session-id@1:0' },
    useEmptyPassphrase: true,
    ...overrides,
});

export const MOCK_STAKING_CALL_ID = '9b2c6f3e-4a1d-4e8b-9c7f-2d5e8a1b3c4d';

export const mockStakingDeviceCall = (
    overrides: Partial<StakingDeviceCall> = {},
): StakingDeviceCall => ({
    device: mockStakingSigningDevice(),
    chunkify: true,
    callId: MOCK_STAKING_CALL_ID,
    ...overrides,
});

export const mockStakingRunOnDevice =
    (deviceCall: Partial<StakingDeviceCall> = {}): SignStepParams['runOnDevice'] =>
    call =>
        call(mockStakingDeviceCall(deviceCall));
