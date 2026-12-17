import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import type { GetTrezorConnectDep } from '@trezor/connect-common';

import type {
    GetAccountTransactionsDep,
    GetBitcoinAmountUnitDep,
    GetBlockchainUrlDep,
    GetConsensusBranchIdDep,
    GetIsAddressChunkifiedDep,
    StoreResolvedEthereumNonceDep,
} from './send/SignTransaction';

export type NetworkSuiteCommonModuleApi = GetTrezorBlockchainDep<
    'getAccountInfo' | 'getInfo' | 'getRawTransactions' | 'evmRpcCall'
> &
    GetTrezorConnectDep<
        | 'signTransaction'
        | 'cardanoSignTransaction'
        | 'ethereumSignTransaction'
        | 'rippleSignTransaction'
        | 'solanaComposeTransaction'
        | 'solanaSignTransaction'
        | 'stellarSignTransaction'
        | 'tronComposeTransaction'
        | 'tronSignTransaction'
    > &
    GetIsAddressChunkifiedDep &
    GetBitcoinAmountUnitDep &
    GetConsensusBranchIdDep &
    GetAccountTransactionsDep &
    GetBlockchainUrlDep &
    StoreResolvedEthereumNonceDep;
