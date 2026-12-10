import { type Dispatch, type UnknownAction } from '@reduxjs/toolkit';
import { type MiddlewareAPI } from 'redux';

import { type SelectedAccountRootState, selectSelectedAccount } from '@suite/account';
import { type RouterRootState, selectRouteName, selectRouterApp } from '@suite/router';
import {
    type ConnectPopupStateRootState,
    selectConnectPopupCall,
} from '@suite-common/connect-popup';
import {
    type AccountsRootState,
    PAYMENT_REQUEST_BUTTON_NAMES,
    type SendRootState,
    type StakeSliceRootState,
    type TronStakeRootState,
    type YieldRootState,
    selectAccountByKey,
    selectSendFormAccountKey,
    selectStakeAccount,
} from '@suite-common/wallet-core';
import { type DeviceButtonRequestCode, UI_EVENTS, isUiEventOfType } from '@trezor/connect';

type ButtonRequestMiddlewareState = SelectedAccountRootState &
    RouterRootState &
    ConnectPopupStateRootState &
    AccountsRootState &
    SendRootState &
    StakeSliceRootState &
    YieldRootState &
    TronStakeRootState;

const SIGN_TX_NETWORK_TYPES = ['cardano', 'ethereum', 'stellar', 'tron'] as const;

const SIGN_TX_ROUTES = [
    'wallet-send',
    'wallet-index',
    'wallet-trading-exchange-confirm',
    'wallet-trading-exchange-approval',
    'wallet-trading-sell-confirm',
    // The Earn dashboard and the staking position page open the staking modals, which sign there.
    'suite-earn',
    'earn-staking-position',
    'earn-yield-deposit',
    'earn-yield-withdraw',
    'earn-yield-claim',
    // The clear-signed wrap/unwrap review needs these too: firmware announces its provider and
    // intent screens with ButtonRequest_Other (confirm_action's default), which without remapping
    // would replace the review with ConfirmActionModal midway and reset its step tracking.
    'earn-yield-wrap',
    'earn-yield-unwrap',
    'earn-tron-stake',
    'earn-tron-vote',
    'earn-tron-unstake',
    'earn-tron-withdraw',
    'earn-tron-claim',
] as const;

const SIGN_TX_CONNECT_METHODS = [
    'cardanoSignTransaction',
    'ethereumSignTransaction',
    'stellarSignTransaction',
] as const;

// The Trezor's WARD screens (queue, set and delete an entry, the conflicts of a flush) and the label
// screen of DisplayAddress mostly come as ButtonRequest_ConfirmOutput, which opens the transaction
// review. None of them belongs to a transaction, so whatever their code, they get the plain device
// confirmation. A prefix also catches WARD screens added later.
const isWardConfirmation = (name: string | undefined) =>
    name !== undefined && (name.startsWith('ward_') || name === 'display_address_label');

const getAccountForButtonRequest = (state: ButtonRequestMiddlewareState) => {
    // Only a wallet page selects an account. One left selected after a foreground app, as the
    // device switcher, opened another page would otherwise stand in for the flow signing there.
    // The flows' accounts below are not read first, as the stake flow keeps its account after a
    // signing timeout, which would then stand in for the account of a wallet page.
    const account = selectRouterApp(state) === 'wallet' ? selectSelectedAccount(state) : undefined;
    if (account) return account;

    const yieldAccountKey = state.wallet.stablecoinYield.txReview.accountKey;
    if (yieldAccountKey) return selectAccountByKey(state, yieldAccountKey);

    const tronStakeAccountKey = state.wallet.tronStake.txReview.accountKey;
    if (tronStakeAccountKey) return selectAccountByKey(state, tronStakeAccountKey);

    // The stake flow names its account only while a transaction is in review, and the Earn pages
    // keep no selected account to read instead.
    const stakeAccount = selectStakeAccount(state);
    if (stakeAccount) return stakeAccount;

    const sendAccountKey = selectSendFormAccountKey(state);
    if (sendAccountKey) return selectAccountByKey(state, sendAccountKey);

    return undefined;
};

const shouldRemapToSignTx = (
    code: DeviceButtonRequestCode,
    name: string | undefined,
    state: ButtonRequestMiddlewareState,
): boolean => {
    // Signing syncs WARD inside the call, and a WARD screen on the send route is no signing screen.
    if (isWardConfirmation(name)) return false;

    if (
        name === 'confirm_ethereum_approve' &&
        (code === 'ButtonRequest_Other' || code === 'ButtonRequest_Warning')
    ) {
        return true;
    }

    if (code !== 'ButtonRequest_Other') return false;

    // SLIP-24 payment request review screens. Without remapping they route to ConfirmActionModal
    // instead of the transaction review modal. Detected by name so it works on bitcoin-like networks
    // (absent from SIGN_TX_NETWORK_TYPES) without affecting regular sends.
    if (name !== undefined && PAYMENT_REQUEST_BUTTON_NAMES.includes(name)) {
        return true;
    }

    const account = getAccountForButtonRequest(state);
    const activeCall = selectConnectPopupCall(state);

    const isInSuite =
        SIGN_TX_NETWORK_TYPES.some(type => type === account?.networkType) &&
        SIGN_TX_ROUTES.some(route => route === selectRouteName(state));

    const isInConnectCall =
        activeCall?.state === 'ongoing' &&
        SIGN_TX_CONNECT_METHODS.some(method => method === activeCall.method);

    return isInSuite || isInConnectCall;
};

const buttonRequest =
    (api: MiddlewareAPI<Dispatch<UnknownAction>, ButtonRequestMiddlewareState>) =>
    (next: Dispatch<UnknownAction>) =>
    (action: UnknownAction): UnknownAction => {
        // firmware bug https://github.com/trezor/trezor-firmware/issues/35
        // ugly hack to make Cardano review modal work
        // ugly hack to make Ethereum staking and bump fee review modal on specific devices work
        // root cause of this bug is wrong button request ButtonRequest_Other from CardanoSignTx - should be ButtonRequest_SignTx
        if (isUiEventOfType(action, UI_EVENTS.BUTTON_REQUEST)) {
            if (
                isWardConfirmation(action.payload.name) &&
                action.payload.code !== 'ButtonRequest_Other'
            ) {
                api.dispatch({
                    ...action,
                    payload: { ...action.payload, code: 'ButtonRequest_Other' },
                });

                return action;
            }

            if (shouldRemapToSignTx(action.payload.code, action.payload.name, api.getState())) {
                api.dispatch({
                    ...action,
                    payload: { ...action.payload, code: 'ButtonRequest_SignTx' },
                });

                return action;
            }

            if (action.payload.code === 'ButtonRequest_Address') {
                const activeCall = selectConnectPopupCall(api.getState());
                // Skip if address confirmation modal open
                if (activeCall?.state === 'address-confirmation') {
                    return action;
                }
            }
        }

        return next(action);
    };
export default buttonRequest;
