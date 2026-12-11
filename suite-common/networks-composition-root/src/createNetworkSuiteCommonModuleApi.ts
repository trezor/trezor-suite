import type { Dispatch } from '@reduxjs/toolkit';

import {
    type BlockchainRootState,
    type TransactionsRootState,
    type WalletSettingsRootState,
    selectAccountTransactions,
    selectAddressDisplayType,
    selectBitcoinAmountUnit,
    selectBlockchainUrlBySymbol,
    selectConsensusBranchId,
    sendFormActions,
} from '@suite-common/wallet-core';
import { AddressDisplayOptions, createAccountKey } from '@suite-common/wallet-types';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import type { GetTrezorConnectDep } from '@trezor/connect-common';
import { toGetter } from '@trezor/dependency-injection';
import type {
    GetDefinitionsChannelDep,
    NetworkSuiteCommonModuleApi,
    SignTransactionAccount,
} from '@trezor/network-module-suite-common-types';

export type NetworkSuiteCommonModuleApiState = WalletSettingsRootState &
    BlockchainRootState &
    TransactionsRootState;

export type NetworkSuiteCommonModuleApiDeps = {
    getState: () => NetworkSuiteCommonModuleApiState;
    dispatch: Dispatch;
} & GetDefinitionsChannelDep &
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
    >;

export const createNetworkSuiteCommonModuleApi = (
    deps: NetworkSuiteCommonModuleApiDeps,
): NetworkSuiteCommonModuleApi => ({
    getTrezorConnect: deps.getTrezorConnect,
    getTrezorBlockchain: () => TrezorBlockchain,
    getDefinitionsChannel: deps.getDefinitionsChannel,
    fetch: globalThis.fetch.bind(globalThis),
    getIsAddressChunkified: toGetter(
        deps.getState,
        (state: WalletSettingsRootState) =>
            selectAddressDisplayType(state) === AddressDisplayOptions.CHUNKED,
    ),
    getBitcoinAmountUnit: toGetter(deps.getState, selectBitcoinAmountUnit),
    getConsensusBranchId: toGetter(deps.getState, selectConsensusBranchId),
    getAccountTransactions: toGetter(
        deps.getState,
        (
            state: TransactionsRootState,
            account: Pick<SignTransactionAccount, 'descriptor' | 'symbol' | 'deviceState'>,
        ) =>
            selectAccountTransactions(
                state,
                createAccountKey({
                    accountDescriptor: account.descriptor,
                    networkSymbol: account.symbol,
                    deviceStaticSessionId: account.deviceState,
                }),
            ),
    ),
    getBlockchainUrl: toGetter(deps.getState, selectBlockchainUrlBySymbol),
    storeResolvedEthereumNonce: (nonce: string) => {
        deps.dispatch(sendFormActions.storeResolvedEthereumNonce(nonce));
    },
});
