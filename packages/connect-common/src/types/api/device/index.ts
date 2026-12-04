import type { cipherKeyValue } from './cipherKeyValue';
import type { getDeviceState } from './getDeviceState';
import type { getFeatures } from './getFeatures';
import type { getOwnershipId } from './getOwnershipId';
import type { getOwnershipProof } from './getOwnershipProof';
import type { requestLogin } from './requestLogin';
import type { showDeviceTutorial } from './showDeviceTutorial';
import type { unlockPath } from './unlockPath';

// Device configuration, firmware, security, and hardware control
export type TrezorConnectDevice = {
    getFeatures: typeof getFeatures;
    getDeviceState: typeof getDeviceState;
    showDeviceTutorial: typeof showDeviceTutorial;
    requestLogin: typeof requestLogin;
    cipherKeyValue: typeof cipherKeyValue;
    unlockPath: typeof unlockPath;
    getOwnershipId: typeof getOwnershipId;
    getOwnershipProof: typeof getOwnershipProof;
};
