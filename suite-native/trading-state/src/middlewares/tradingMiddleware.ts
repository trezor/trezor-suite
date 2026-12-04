import { type UnknownAction, isAnyOf } from '@reduxjs/toolkit';

import { type DeviceRootState, deviceActions, selectSelectedDevice } from '@suite-common/device';
import { tradingExchangeActions, tradingSellActions } from '@suite-common/trading';
import { type AccountsRootState, formDraftActions } from '@suite-common/wallet-core';
import { createMiddlewareWithExtraDeps } from '@trezor/redux-utils';

import {
    type TradingRootState,
    buyActions,
    exchangeActions,
    sellActions,
    tradingActions,
} from '../reducers';
import { updateTradeApiKeyThunk } from '../thunks/updateTradeApiKeyThunk';
import { getFormDraftKeyByTradeType } from '../utils';

type TradingMiddlewareState = DeviceRootState & TradingRootState & AccountsRootState;

const isTradeApiKeyAccountAction = isAnyOf(
    tradingActions.setActiveTradingType,
    tradingActions.clearSelectedAccounts,
    tradingSellActions.setTradingAccountKey,
    tradingExchangeActions.setTradingAccountKey,
    buyActions.clearState,
    buyActions.assetChanged,
    sellActions.clearState,
    exchangeActions.clearState,
);

const isTradeApiKeyTrigger = (action: UnknownAction) =>
    isTradeApiKeyAccountAction(action) ||
    (tradingActions.setReceiveAccount.match(action) && action.payload.tradingType === 'buy');

export const prepareTradingMiddleware = createMiddlewareWithExtraDeps<
    void,
    UnknownAction,
    TradingMiddlewareState
>((action, { dispatch, next, getState }) => {
    let skipRemoveDraftCheck = false;

    // When user starts with read-only device and then connects the physical device,
    // we want to skip removing drafts and clearing accounts.
    if (isAnyOf(deviceActions.selectDevice)(action) && action.payload?.connected === true) {
        const { id: nextId, instance: nextInstance } = action.payload;
        const prevDevice = selectSelectedDevice(getState());
        const isSameWallet =
            prevDevice && nextId === prevDevice.id && nextInstance === prevDevice.instance;

        if (isSameWallet) {
            skipRemoveDraftCheck = true;
        }
    }

    next(action);

    if (isTradeApiKeyTrigger(action)) {
        dispatch(updateTradeApiKeyThunk());
    }

    if (skipRemoveDraftCheck) {
        return action;
    }

    if (isAnyOf(deviceActions.selectDevice)(action)) {
        dispatch(tradingActions.clearSelectedAccounts());
    }

    if (
        isAnyOf(
            deviceActions.selectDevice,
            tradingActions.setTradingEnvironment,
            buyActions.clearState,
            exchangeActions.clearState,
            sellActions.clearState,
        )(action)
    ) {
        dispatch(formDraftActions.removeDraft({ key: getFormDraftKeyByTradeType('sell') }));
        dispatch(formDraftActions.removeDraft({ key: getFormDraftKeyByTradeType('exchange') }));
    }

    return action;
});
