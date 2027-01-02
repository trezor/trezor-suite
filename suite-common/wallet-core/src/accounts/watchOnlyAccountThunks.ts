import {
    type DeviceRootState,
    PORTFOLIO_TRACKER_DEVICE_STATE,
    selectDeviceThunk,
} from '@suite-common/device';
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
import { getNetworkType, isNetworkWithTokens } from '@suite-common/wallet-config';
import { type Account, type Timestamp } from '@suite-common/wallet-types';
import {
    getAccountIdentity,
    getBackendFromSettings,
    isWatchOnlyAccount,
    shouldUseIdentities,
} from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type AccountInfo } from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import type { Bip43Path } from '@trezor/crypto-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { convertTaprootXpub } from '@trezor/utils';

import { accountsActions } from './accountsActions';
import { ACCOUNTS_MODULE_PREFIX } from './accountsConstants';
import { type AccountsRootState } from './accountsReducer';
import {
    selectWatchOnlyWallet,
    selectWatchOnlyWalletAccount,
    selectWatchOnlyWalletAccounts,
} from './watchOnlyWalletSelectors';
import {
    type BlockchainRootState,
    selectNetworkBlockchainInfo,
} from '../blockchain/blockchainReducer';
import { createImportedDeviceThunk } from '../device/deviceThunks';
import {
    type UpdateFiatRatesThunkState,
    updateFiatRatesThunk,
} from '../fiat-rates/fiatRatesThunks';
import {
    type WalletSettingsRootState,
    selectBaseCurrency,
} from '../settings/walletSettingsReducer';

export type WatchOnlyAccountError = 'fetch-failed' | 'private-key' | 'already-in-wallet';

/**
 * Told by the prefix (xprv, zprv, tprv, Ltpv…), without decoding the key. Such a text must never
 * leave the app, while a public key (xpub, zpub, Ltub…) is what a backend is asked about.
 */
export const looksLikeExtendedPrivateKey = (descriptor: string) =>
    /^[A-Za-z]{1,2}pr?v/.test(descriptor.trim());

// Only discovery reports which backend serves an account. A watch-only one takes the backend the
// network is configured with, so a direct-RPC account is refreshed and paged like a discovered one.
const getWatchOnlyAccountBackendType = (state: BlockchainRootState, symbol: NetworkSymbol) => {
    const { type } = getBackendFromSettings(
        symbol,
        selectNetworkBlockchainInfo(state, symbol)?.backends,
    );

    return type === 'coinjoin' ? undefined : type;
};

export const getNextWatchOnlyAccountIndex = (accounts: readonly Account[]) =>
    Math.max(-1, ...accounts.filter(isWatchOnlyAccount).map(account => account.index)) + 1;

export type FetchWatchOnlyAccountInfoThunkState = UpdateFiatRatesThunkState &
    DeviceRootState &
    WalletSettingsRootState;

export const fetchWatchOnlyAccountInfoThunk = createThunk<
    AccountInfo,
    { symbol: NetworkSymbol; descriptor: string },
    {
        rejectValue: { error: WatchOnlyAccountError; message?: string };
        state: FetchWatchOnlyAccountInfoThunkState;
    }
>(
    `${ACCOUNTS_MODULE_PREFIX}/fetchWatchOnlyAccountInfo`,
    async ({ symbol, descriptor }, { dispatch, rejectWithValue, getState }) => {
        if (looksLikeExtendedPrivateKey(descriptor)) {
            return rejectWithValue({ error: 'private-key' });
        }

        const baseCurrencyCode = selectBaseCurrency(getState());
        const updateFiatRates = (tokenAddresses: TokenAddress[] = []) =>
            dispatch(
                updateFiatRatesThunk({
                    tickers:
                        tokenAddresses.length > 0
                            ? tokenAddresses.map(tokenAddress => ({ symbol, tokenAddress }))
                            : [{ symbol }],
                    rateType: 'current',
                    baseCurrencyCode,
                    fetchAttemptTimestamp: Date.now() as Timestamp,
                }),
            );

        try {
            const [response] = await Promise.all([
                TrezorBlockchain.getAccountInfo({
                    coin: asCoinSymbol(symbol),
                    identity: shouldUseIdentities(symbol)
                        ? getAccountIdentity({ deviceState: PORTFOLIO_TRACKER_DEVICE_STATE })
                        : undefined,
                    // Connect requires an apostrophe in Taproot descriptors.
                    descriptor:
                        convertTaprootXpub({ xpub: descriptor, direction: 'h-to-apostrophe' }) ??
                        descriptor,
                    details: 'txs',
                    protocols: getNetworkType(symbol) === 'ethereum' ? ['erc4626'] : undefined,
                }),
                updateFiatRates(),
            ]);

            if (!response.success) {
                return rejectWithValue({ error: 'fetch-failed', message: response.error.message });
            }

            if (!selectNetworkTokenDefinitions(getState(), symbol) && isNetworkWithTokens(symbol)) {
                await Promise.all(
                    getSupportedDefinitionTypes(symbol).map(type =>
                        dispatch(getTokenDefinitionThunk({ symbol, type })),
                    ),
                );
            }

            const knownTokens = selectFilterKnownTokens(
                getState(),
                symbol,
                response.payload.tokens ?? [],
            );

            if (knownTokens.length > 0) {
                updateFiatRates(knownTokens.map(token => token.contract as TokenAddress));
            }

            return response.payload;
        } catch (error) {
            return rejectWithValue({ error: 'fetch-failed', message: error?.message });
        }
    },
);

export type AddWatchOnlyAccountThunkState = AccountsRootState &
    BlockchainRootState &
    DeviceRootState &
    TokenDefinitionsRootState &
    NetworksRootState;

export type AddWatchOnlyAccountThunkDeps = WithServices<GetTokenDefinitionsEnabledNetworksDep>;

export const addWatchOnlyAccountThunk = createThunk<
    Account,
    { accountInfo: AccountInfo; accountLabel?: string; symbol: NetworkSymbol },
    {
        rejectValue: { error: WatchOnlyAccountError };
        state: AddWatchOnlyAccountThunkState;
        extra: AddWatchOnlyAccountThunkDeps;
    }
>(
    `${ACCOUNTS_MODULE_PREFIX}/addWatchOnlyAccount`,
    async ({ accountInfo, accountLabel, symbol }, { dispatch, getState, rejectWithValue }) => {
        if (!selectWatchOnlyWallet(getState())) {
            await dispatch(createImportedDeviceThunk());
        }

        if (selectWatchOnlyWalletAccount(getState(), accountInfo.descriptor, symbol)) {
            return rejectWithValue({ error: 'already-in-wallet' });
        }

        const createAccountAction = accountsActions.createAccount(
            {
                deviceState: PORTFOLIO_TRACKER_DEVICE_STATE,
                index: getNextWatchOnlyAccountIndex(
                    selectWatchOnlyWalletAccounts(getState(), symbol),
                ),
                // No Trezor holds the key, so the account has no derivation path to sign with.
                path: '' as Bip43Path,
                accountType: 'imported',
                symbol,
                backendType: getWatchOnlyAccountBackendType(getState(), symbol),
                accountInfo,
                imported: true,
                accountLabel,
                visible: true,
            },
            selectSupportedNetworkSymbols(getState()),
        );

        dispatch(createAccountAction);
        dispatch(periodicCheckTokenDefinitionsThunk());

        return createAccountAction.payload.account;
    },
);

export type SelectWatchOnlyWalletThunkState = DeviceRootState;

export const selectWatchOnlyWalletThunk = createThunk<
    void,
    void,
    { state: SelectWatchOnlyWalletThunkState }
>(`${ACCOUNTS_MODULE_PREFIX}/selectWatchOnlyWallet`, (_, { dispatch, getState }) => {
    const watchOnlyWallet = selectWatchOnlyWallet(getState());

    if (watchOnlyWallet) {
        dispatch(selectDeviceThunk({ device: watchOnlyWallet }));
    }
});
