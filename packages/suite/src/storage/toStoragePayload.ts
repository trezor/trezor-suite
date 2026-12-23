import { getSupportedNetworks } from '@suite-common/wallet-config';

import { type StorageLoadPayload } from './StorageLoadPayload';
import { type StoredState } from './readStoredState';

export const toStoragePayload = (stored: StoredState): StorageLoadPayload => ({
    // Hydration runs before network metadata is loaded into Redux.
    // TODO(#30572): Supply migration ordering without the legacy registry.
    supportedNetworks: getSupportedNetworks(),
    ...stored,
});
