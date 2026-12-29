import {
    type Dispatch,
    type ListenerMiddlewareInstance,
    type UnknownAction,
} from '@reduxjs/toolkit';

import { setBitcoinAmountUnits } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { TRADING_QUOTES_DEBOUNCE_MS } from '../constants';
import { getNetworkDecimalsWithFallback } from '../utils';
import { type CryptoInputUnit } from '../utils/cryptoInputUtils';

type QuotesRequestListenerActions<TDebouncedRequest> = {
    cryptoAmountUnitChanged: (unit: CryptoInputUnit) => UnknownAction;
    quotesDebounceStarted: () => UnknownAction;
    quotesRequestDebounced: (request: TDebouncedRequest | undefined) => UnknownAction;
};

type QuotesRequestListenerParams<TState, TDebouncedRequest> = {
    selectRequestKey: (state: TState) => string | undefined;
    getRequest: (state: TState) => TDebouncedRequest | undefined;
    selectIsAmountInSats: (state: TState) => boolean;
    selectNetworkSymbol: (state: TState) => NetworkSymbol | undefined;
    isDebouncedChange: (action: UnknownAction) => boolean;
    actions: QuotesRequestListenerActions<TDebouncedRequest>;
};

export const startQuotesRequestListening = <TState, TDebouncedRequest>(
    middleware: ListenerMiddlewareInstance<TState, Dispatch>,
    {
        selectRequestKey,
        getRequest,
        selectIsAmountInSats,
        selectNetworkSymbol,
        isDebouncedChange,
        actions,
    }: QuotesRequestListenerParams<TState, TDebouncedRequest>,
) => {
    middleware.startListening({
        actionCreator: setBitcoinAmountUnits,
        effect: (_action, api) => {
            const isAmountInSats = selectIsAmountInSats(api.getState());

            if (isAmountInSats === selectIsAmountInSats(api.getOriginalState())) {
                return;
            }

            api.dispatch(
                actions.cryptoAmountUnitChanged({
                    isAmountInSats,
                    decimals: getNetworkDecimalsWithFallback(selectNetworkSymbol(api.getState())),
                }),
            );
        },
    });

    middleware.startListening({
        predicate: (_action, currentState, previousState) =>
            selectRequestKey(currentState) !== selectRequestKey(previousState),
        effect: async (action, api) => {
            api.cancelActiveListeners();

            const request = getRequest(api.getState());

            if (!request) {
                api.dispatch(actions.quotesRequestDebounced(undefined));

                return;
            }

            // The quotes query fetches whenever the debounced request changes; typing must not.
            if (isDebouncedChange(action)) {
                api.dispatch(actions.quotesDebounceStarted());
                await api.delay(TRADING_QUOTES_DEBOUNCE_MS);
            }

            api.dispatch(actions.quotesRequestDebounced(request));
        },
    });
};
