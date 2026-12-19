import { type Dispatch } from '@reduxjs/toolkit';

import { type NetworksRootState, selectSupportedNetworkSymbols } from '@suite-common/networks';
import { type DiscoveryTrigger } from '@suite-common/wallet-types';
import TrezorConnect, { PROTO } from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import { isNative } from '@trezor/env-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createThunk } from '@trezor/redux-utils';

import {
    changeCoinVisibilityEvent,
    changeNetworks,
    setBitcoinAmountUnits,
} from './walletSettingsActions';
import { WALLET_SETTINGS } from './walletSettingsConstants';
import {
    type WalletSettingsRootState,
    selectBitcoinAmountUnit,
    selectEnabledNetworks,
} from './walletSettingsReducer';
import { accountsActions } from '../accounts/accountsActions';
import { isEvmAccountNetwork } from '../accounts/evmAccountSelectors';
import { selectDeviceSupportedNetworks } from '../device/deviceSelectors';
import { type WalletCoreCompoundRootState, selectAccountsToBeForgotten } from '../selectors';

export type ChangeEvmAccountVisibilityThunkState = WalletCoreCompoundRootState & NetworksRootState;

export const changeEvmAccountVisibilityThunk = createThunk<
    void,
    { shouldBeVisible: boolean },
    { state: ChangeEvmAccountVisibilityThunkState }
>(
    '@wallet-settings/change-evm-account-visibility',
    async ({ shouldBeVisible }, { dispatch, getState }) => {
        const enabled = selectEnabledNetworks(getState());
        const added = shouldBeVisible
            ? selectDeviceSupportedNetworks(getState()).filter(
                  symbol => isEvmAccountNetwork(symbol) && !enabled.includes(symbol),
              )
            : [];
        const changed = shouldBeVisible ? added : enabled.filter(isEvmAccountNetwork);
        if (!changed.length) return;

        const next = shouldBeVisible
            ? [...enabled, ...added]
            : enabled.filter(symbol => !isEvmAccountNetwork(symbol));
        dispatch(changeNetworks(next, selectSupportedNetworkSymbols(getState())));

        if (!shouldBeVisible) {
            const removed = selectAccountsToBeForgotten(getState());
            if (removed.length > 0) dispatch(accountsActions.removeAccount(removed));
        }
        if (added.length) {
            await TrezorConnect.updateConnectSettings({
                enabledNetworks: added.map(symbol => ({ coin: asCoinSymbol(symbol) })),
            });
        }

        for (const symbol of changed) {
            dispatch(changeCoinVisibilityEvent({ symbol, shouldBeVisible }));
        }
    },
);

export type ChangeCoinVisibilityThunkState = ChangeEvmAccountVisibilityThunkState;

export const changeCoinVisibilityThunk = createThunk<
    void,
    {
        symbol: NetworkSymbol;
        shouldBeVisible: boolean;
        discoveryTrigger?: DiscoveryTrigger;
    },
    { state: ChangeCoinVisibilityThunkState }
>(
    WALLET_SETTINGS.CHANGE_COIN_VISIBILITY,
    async ({ symbol, shouldBeVisible }, { dispatch, getState }) => {
        if (!isNative() && isEvmAccountNetwork(symbol)) {
            await dispatch(changeEvmAccountVisibilityThunk({ shouldBeVisible })).unwrap();

            return;
        }

        let enabledNetworks = selectEnabledNetworks(getState());
        const isAlreadyEnabled = enabledNetworks.find(enabledSymbol => enabledSymbol === symbol);
        if (!shouldBeVisible) {
            enabledNetworks = enabledNetworks.filter(enabledSymbol => enabledSymbol !== symbol);
        } else if (!isAlreadyEnabled) {
            enabledNetworks = [...enabledNetworks, symbol];
        }
        // Suite is the source of truth for its coin settings — update Redux/UI first so the toggle
        // is responsive and never blocks on Connect.
        dispatch(changeNetworks(enabledNetworks, selectSupportedNetworkSymbols(getState())));

        // Declare an enabled coin to Connect (one-way widening — disabling is intentionally not
        // propagated; Connect keeps deriving until the next init). Right after the Redux update (not
        // at the end) so it runs before any later state read.
        if (shouldBeVisible && !isAlreadyEnabled) {
            await TrezorConnect.updateConnectSettings({
                enabledNetworks: [{ coin: asCoinSymbol(symbol) }],
            });
        }

        const accountsToRemove = selectAccountsToBeForgotten(getState());
        if (accountsToRemove.length > 0) {
            dispatch(accountsActions.removeAccount(accountsToRemove));
        }

        // this seems to be only for analyticsMiddleware
        // TODO: why does it fire an action with the same type as the thunk??
        dispatch(changeCoinVisibilityEvent({ symbol, shouldBeVisible }));
    },
);

type ToggleBitcoinAmountUnitsThunkState = WalletSettingsRootState;

export const toggleBitcoinAmountUnitsThunk =
    () => (dispatch: Dispatch, getState: () => ToggleBitcoinAmountUnitsThunkState) => {
        const currentUnits = selectBitcoinAmountUnit(getState());

        const nextUnits =
            currentUnits === PROTO.AmountUnit.BITCOIN
                ? PROTO.AmountUnit.SATOSHI
                : PROTO.AmountUnit.BITCOIN;

        dispatch(setBitcoinAmountUnits(nextUnits));
    };
