import { asDeviceUniquePath } from '@trezor/connect-common';

import type { StakingSigningDevice } from '../src';

export const mockStakingSigningDevice = (
    overrides: Partial<StakingSigningDevice> = {},
): StakingSigningDevice => ({
    path: asDeviceUniquePath('1'),
    instance: 0,
    state: { staticSessionId: 'mock-static-session-id@1:0' },
    useEmptyPassphrase: true,
    ...overrides,
});
