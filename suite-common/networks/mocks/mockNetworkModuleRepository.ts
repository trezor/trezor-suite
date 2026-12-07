import { type NetworkSymbol } from '@trezor/network-module-types';

import { type NetworkModuleRepository } from '../src';

export const mockNetworkModuleRepository = (
    overrides: Partial<NetworkModuleRepository> = {},
): NetworkModuleRepository => ({
    get: () => {
        throw new Error('Network module repository mock is not implemented.');
    },
    getSupportedNetworks: () => [],
    isSupportedNetwork: (_symbol: string): _symbol is NetworkSymbol => false,
    ...overrides,
});
