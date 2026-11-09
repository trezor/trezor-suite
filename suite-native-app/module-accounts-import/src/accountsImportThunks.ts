import { PORTFOLIO_TRACKER_DEVICE_STATE } from '@suite-common/device';
import { type NetworksRootState, selectSupportedNetworkSymbols } from '@suite-common/networks';
import {
    type GetTokenDefinitionsEnabledNetworksDep,
    type TokenDefinitionsRootState,
    getSupportedDefinitionTypes,
    getTokenDefinitionThunk,
    periodicCheckTokenDefinitionsThunk,
    selectFilterKnownTokens,
    selectNetworkTokenDefinitions,
} from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import { type AccountType, getNetworkType, isNetworkWithTokens } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    type BlockchainRootState,
    type UpdateFiatRatesThunkState,
    accountsActions,
    selectAccountsByNetworkAndDeviceState,
    selectNetworkBlockchainInfo,
    updateFiatRatesThunk,
} from '@suite-common/wallet-core';
import { type Account, type Timestamp } from '@suite-common/wallet-types';
import {
    getAccountIdentity,
    getBackendFromSettings,
    shouldUseIdentities,
} from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type AccountInfo } from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import type { Bip43Path } from '@trezor/crypto-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { convertTaprootXpub } from '@trezor/utils';
import { getXpubOrDescriptorInfo } from '@trezor/utxo-lib';

import { selectPortfolioTrackerAccountByDescriptorAndNetworkSymbol } from './accountsImportSelectors';
import { paymentTypeToAccountType } from './constants';
import { withoutDescriptorChecksum } from './descriptorChecksum';

const ACCOUNTS_IMPORT_MODULE_PREFIX = '@suite-native/accountsImport';

type ImportAssetThunkPayload = {
    accountInfo: AccountInfo;
    accountLabel: string;
    symbol: NetworkSymbol;
};

const getAccountTypeFromDescriptor = (descriptor: string, symbol: NetworkSymbol): AccountType => {
    // account type supported only for btc and ltc
    if (symbol !== 'btc' && symbol !== 'ltc' && symbol !== 'test') return 'imported';
    const { paymentType } = getXpubOrDescriptorInfo(descriptor);

    return paymentTypeToAccountType[paymentType];
};

// Only discovery reports which backend serves an account. An imported one takes the backend the
// network is configured with, so a direct-RPC account is refreshed and paged like a discovered one.
const getImportedAccountBackendType = (state: BlockchainRootState, symbol: NetworkSymbol) => {
    const { type } = getBackendFromSettings(
        symbol,
        selectNetworkBlockchainInfo(state, symbol)?.backends,
    );

    return type === 'coinjoin' ? undefined : type;
};

export const getNextImportedAccountIndex = (accounts: readonly Account[]) =>
    Math.max(-1, ...accounts.map(account => account.index)) + 1;

export type ImportAccountThunkState = AccountsRootState &
    BlockchainRootState &
    TokenDefinitionsRootState &
    NetworksRootState;

export type ImportAccountThunkDeps = WithServices<GetTokenDefinitionsEnabledNetworksDep>;

export const importAccountThunk = createThunk<
    void,
    ImportAssetThunkPayload,
    { state: ImportAccountThunkState; extra: ImportAccountThunkDeps }
>(
    `${ACCOUNTS_IMPORT_MODULE_PREFIX}/importAccountThunk`,
    ({ accountInfo, accountLabel, symbol }, { dispatch, getState }) => {
        const deviceState = PORTFOLIO_TRACKER_DEVICE_STATE;

        const deviceNetworkAccounts = selectAccountsByNetworkAndDeviceState(
            getState(),
            deviceState,
            symbol,
        );
        const existingAccount = selectPortfolioTrackerAccountByDescriptorAndNetworkSymbol(
            getState(),
            accountInfo.descriptor,
            symbol,
        );

        if (existingAccount) {
            dispatch(
                accountsActions.updateAccount(
                    {
                        ...existingAccount,
                        backendType: getImportedAccountBackendType(getState(), symbol),
                    },
                    accountInfo,
                ),
            );
        } else {
            const accountType = getAccountTypeFromDescriptor(accountInfo.descriptor, symbol);
            const imported = true;
            const nextIndex = getNextImportedAccountIndex(deviceNetworkAccounts);

            dispatch(
                accountsActions.createAccount(
                    {
                        deviceState,
                        index: nextIndex,
                        path: (accountInfo?.path ?? '') as Bip43Path,
                        accountType,
                        symbol,
                        backendType: getImportedAccountBackendType(getState(), symbol),
                        accountInfo,
                        imported,
                        accountLabel,
                        visible: true,
                    },
                    selectSupportedNetworkSymbols(getState()),
                ),
            );
        }
        dispatch(periodicCheckTokenDefinitionsThunk());
    },
);

export type GetAccountInfoThunkState = UpdateFiatRatesThunkState;

export const getAccountInfoThunk = createThunk<
    AccountInfo,
    { symbol: NetworkSymbol; baseCurrencyCode: BaseCurrencyCode; xpubAddress: string },
    { rejectValue: string; state: GetAccountInfoThunkState }
>(
    `${ACCOUNTS_IMPORT_MODULE_PREFIX}/getAccountInfo`,
    async ({ symbol, baseCurrencyCode, xpubAddress }, { dispatch, rejectWithValue, getState }) => {
        const bareXpubAddress = withoutDescriptorChecksum(xpubAddress);

        // Connect requires apostrophe in Taproot descriptors thus a conversion is necessary.
        const taprootXpubWithApostrophes = convertTaprootXpub({
            xpub: bareXpubAddress,
            direction: 'h-to-apostrophe',
        });

        try {
            const [fetchedAccountInfo] = await Promise.all([
                TrezorBlockchain.getAccountInfo({
                    coin: asCoinSymbol(symbol),
                    identity: shouldUseIdentities(symbol)
                        ? getAccountIdentity({
                              deviceState: PORTFOLIO_TRACKER_DEVICE_STATE,
                          })
                        : undefined,
                    descriptor: taprootXpubWithApostrophes ?? bareXpubAddress,
                    details: 'txs',
                    protocols: getNetworkType(symbol) === 'ethereum' ? ['erc4626'] : undefined,
                }),
                dispatch(
                    updateFiatRatesThunk({
                        tickers: [
                            {
                                symbol,
                            },
                        ],
                        rateType: 'current',
                        baseCurrencyCode,
                        fetchAttemptTimestamp: Date.now() as Timestamp,
                    }),
                ),
            ]);

            if (fetchedAccountInfo?.success) {
                const tokenDefinitions = selectNetworkTokenDefinitions(getState(), symbol);

                // fetch token definitions for this network in case they are needed
                if (!tokenDefinitions && isNetworkWithTokens(symbol)) {
                    const definitionTypes = getSupportedDefinitionTypes(symbol);

                    const promises = definitionTypes.map(async type => {
                        await dispatch(
                            getTokenDefinitionThunk({
                                symbol,
                                type,
                            }),
                        );
                    });
                    await Promise.all(promises);
                }
                // fetch fiat rates for all tokens of newly discovered account
                // Even that there is check in updateFiatRatesThunk, it is better to do it here and do not dispatch thunk at all because it has some overhead and sometimes there could be lot of tokens
                const knownTokens = selectFilterKnownTokens(
                    getState(),
                    symbol,
                    fetchedAccountInfo.payload.tokens ?? [],
                );

                const tickers = knownTokens.map(token => ({
                    symbol,
                    tokenAddress: token.contract as TokenAddress,
                }));

                dispatch(
                    updateFiatRatesThunk({
                        tickers,
                        rateType: 'current',
                        baseCurrencyCode,
                        fetchAttemptTimestamp: Date.now() as Timestamp,
                    }),
                );

                return fetchedAccountInfo.payload;
            } else {
                return rejectWithValue(fetchedAccountInfo.error.message);
            }
        } catch (error) {
            return rejectWithValue(error?.message);
        }
    },
);
