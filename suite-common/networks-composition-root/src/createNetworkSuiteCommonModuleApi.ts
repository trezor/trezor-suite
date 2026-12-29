import type { Dispatch } from '@reduxjs/toolkit';

import {
    type AccountsRootState,
    type BlockchainRootState,
    type TransactionsRootState,
    type WalletSettingsRootState,
    selectAccountTransactions,
    selectAccounts,
    selectAddressDisplayType,
    selectBitcoinAmountUnit,
    selectBlockchainUrlBySymbol,
    selectConsensusBranchId,
    sendFormActions,
    transactionsActions,
} from '@suite-common/wallet-core';
import { AddressDisplayOptions, createAccountKey } from '@suite-common/wallet-types';
import { isTrezorConnectBackendType } from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import type { GetTrezorConnectDep } from '@trezor/connect-common';
import { toGetter } from '@trezor/dependency-injection';
import type {
    NetworkSuiteCommonModuleApi,
    SignTransactionAccount,
    StoreAccountTransactionsParams,
    UtxoTransactionsAccount,
} from '@trezor/network-module-suite-common-types';

export type NetworkSuiteCommonModuleApiState = AccountsRootState &
    WalletSettingsRootState &
    BlockchainRootState &
    TransactionsRootState;

export type NetworkSuiteCommonModuleApiDeps = {
    getState: () => NetworkSuiteCommonModuleApiState;
    dispatch: Dispatch;
} & GetTrezorConnectDep<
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
): NetworkSuiteCommonModuleApi => {
    const getAccount = toGetter(deps.getState, (state: AccountsRootState, accountKey: string) =>
        selectAccounts(state).find(({ key }) => key === accountKey),
    );

    return {
        getTrezorConnect: deps.getTrezorConnect,
        getTrezorBlockchain: () => TrezorBlockchain,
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
        getUtxoTransactionsAccount: (accountKey: string): UtxoTransactionsAccount | undefined => {
            const account = getAccount(accountKey);
            if (!account) return undefined;

            return {
                symbol: account.symbol,
                descriptor: account.descriptor,
                utxoTxids: account.utxo?.map(utxo => utxo.txid) ?? [],
                isSyncedByTrezorConnect: isTrezorConnectBackendType(account.backendType),
            };
        },
        storeAccountTransactions: ({
            accountKey,
            transactions,
        }: StoreAccountTransactionsParams) => {
            const account = getAccount(accountKey);
            if (!account) return;

            deps.dispatch(transactionsActions.addTransaction({ transactions, account }));
        },
    };
};
