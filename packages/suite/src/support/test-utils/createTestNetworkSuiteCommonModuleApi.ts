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
import type { NetworkSuiteCommonModuleApi } from '@trezor/network-module-suite-common-types';
import { mockNetworkSuiteCommonModuleApi } from '@trezor/network-module-suite-common-types/mocks';

type TestNetworkModuleStore = {
    getState: () => WalletSettingsRootState & BlockchainRootState & TransactionsRootState;
    dispatch: Dispatch;
};

export const createTestNetworkSuiteCommonModuleApi = (
    store: TestNetworkModuleStore,
    overrides?: Partial<NetworkSuiteCommonModuleApi>,
): NetworkSuiteCommonModuleApi =>
    mockNetworkSuiteCommonModuleApi({
        getIsAddressChunkified: () =>
            selectAddressDisplayType(store.getState()) === AddressDisplayOptions.CHUNKED,
        getBitcoinAmountUnit: () => selectBitcoinAmountUnit(store.getState()),
        getConsensusBranchId: symbol => selectConsensusBranchId(store.getState(), symbol),
        getAccountTransactions: account =>
            selectAccountTransactions(
                store.getState(),
                createAccountKey({
                    accountDescriptor: account.descriptor,
                    networkSymbol: account.symbol,
                    deviceStaticSessionId: account.deviceState,
                }),
            ),
        getBlockchainUrl: symbol => selectBlockchainUrlBySymbol(store.getState(), symbol),
        storeResolvedEthereumNonce: nonce => {
            store.dispatch(sendFormActions.storeResolvedEthereumNonce(nonce));
        },
        ...overrides,
    });
