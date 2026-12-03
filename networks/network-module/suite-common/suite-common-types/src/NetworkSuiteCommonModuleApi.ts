import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';

export type NetworkSuiteCommonModuleApi = GetTrezorBlockchainDep<'getAccountInfo' | 'evmRpcCall'>;
