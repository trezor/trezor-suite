import { type getSupportedNetworks } from '@suite-common/wallet-config';

import { type StoredState } from './readStoredState';

export type StorageLoadPayload = StoredState & {
    supportedNetworks: ReturnType<typeof getSupportedNetworks>;
};
