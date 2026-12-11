import type { StakingSigningDevice } from '@suite-common/earn-staking-common';
import type { AcquiredDevice } from '@suite-common/suite-types';

declare const acquiredDevice: AcquiredDevice;

// The engine signs with the acquired device, which carries every Connect device param.
const signingDevice: StakingSigningDevice = acquiredDevice;

// @ts-expect-error A signing device names its path; Connect's device identity leaves it optional.
const withoutPath: StakingSigningDevice = { instance: 0 };

void signingDevice;
void withoutPath;
