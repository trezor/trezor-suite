import { mockGetTrezorBlockchain } from './mockGetTrezorBlockchain';
import { mockGetTrezorConnect } from './mockGetTrezorConnect';
import type { NetworkSuiteCommonModuleApi } from '../src/NetworkSuiteCommonModuleApi';

export const mockNetworkSuiteCommonModuleApi = (
    overrides?: Partial<NetworkSuiteCommonModuleApi>,
): NetworkSuiteCommonModuleApi => ({
    getTrezorBlockchain: mockGetTrezorBlockchain,
    getTrezorConnect: mockGetTrezorConnect,
    getIsAddressChunkified: () => false,
    getBitcoinAmountUnit: () => {
        throw new Error('Bitcoin amount unit is not mocked for this test.');
    },
    getConsensusBranchId: () => undefined,
    getAccountTransactions: () => [],
    getBlockchainUrl: () => undefined,
    storeResolvedEthereumNonce: () => {},
    getDefinitionsChannel: () => undefined,
    fetch: () => Promise.resolve({ ok: false } as Response),
    ...overrides,
});
