import { createAction } from '@reduxjs/toolkit';

import {
    type AddressDisplayOptions,
    type HomeAssetsTableGrouping,
    type SuspiciousTransactionsFilter,
} from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type PROTO } from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { WALLET_SETTINGS } from './walletSettingsConstants';

export const setBaseCurrency = createAction(
    WALLET_SETTINGS.SET_BASE_CURRENCY,
    (baseCurrencyCode: BaseCurrencyCode) => ({
        payload: {
            localCurrency: baseCurrencyCode.toLowerCase() as BaseCurrencyCode,
        },
    }),
);

export const changeNetworks = createAction(
    '@wallet-settings/change-networks',
    (enabledNetworks: NetworkSymbol[], supportedNetworks: readonly NetworkSymbol[]) => ({
        payload: { enabledNetworks, supportedNetworks },
    }),
);

export const setMevProtection = createAction(
    WALLET_SETTINGS.SET_MEV_PROTECTION,
    (enabled: boolean) => ({
        payload: enabled,
    }),
);

export const setNetworkReserve = createAction(
    WALLET_SETTINGS.SET_NETWORK_RESERVE,
    (enabled: boolean) => ({ payload: enabled }),
);

export const setSuspiciousTransactionsFilter = createAction(
    WALLET_SETTINGS.SET_SUSPICIOUS_TRANSACTIONS_FILTER,
    (payload: { symbol: NetworkSymbol; filter: SuspiciousTransactionsFilter }) => ({ payload }),
);

export const setAutoEjectEnabled = createAction(
    WALLET_SETTINGS.SET_AUTO_EJECT,
    (enabled: boolean) => ({ payload: enabled }),
);

export const setAddressDisplayType = createAction(
    WALLET_SETTINGS.SET_ADDRESS_DISPLAY_TYPE,
    (value: AddressDisplayOptions) => ({ payload: value }),
);

export const setHomeAssetsTableGrouping = createAction(
    WALLET_SETTINGS.SET_HOME_ASSETS_TABLE_GROUPING,
    (value: HomeAssetsTableGrouping) => ({ payload: value }),
);

export const setAreHomeAssetSmallBalancesShown = createAction(
    WALLET_SETTINGS.SET_ARE_HOME_ASSET_SMALL_BALANCES_SHOWN,
    (areShown: boolean) => ({ payload: areShown }),
);

export const closeHomeAssetTableNewBanner = createAction(
    WALLET_SETTINGS.CLOSE_HOME_ASSET_TABLE_NEW_BANNER,
);

export const closeHomeAssetTableFeedback = createAction(
    WALLET_SETTINGS.CLOSE_HOME_ASSET_TABLE_FEEDBACK,
);

export const setAreWatchOnlyAccountsEnabled = createAction(
    WALLET_SETTINGS.SET_ARE_WATCH_ONLY_ACCOUNTS_ENABLED,
    (areEnabled: boolean) => ({ payload: areEnabled }),
);

export const changeCoinVisibilityEvent = createAction(
    WALLET_SETTINGS.CHANGE_COIN_VISIBILITY,
    (payload: { symbol: NetworkSymbol; shouldBeVisible: boolean }) => ({ payload }),
);

export const setBitcoinAmountUnits = createAction(
    WALLET_SETTINGS.SET_BITCOIN_AMOUNT_UNITS,
    (payload: PROTO.AmountUnit) => ({ payload }),
);
