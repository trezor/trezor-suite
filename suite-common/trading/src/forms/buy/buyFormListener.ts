import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';

import { setBitcoinAmountUnits } from '@suite-common/wallet-core';

import {
    type BuyFormSelectorState,
    selectBuyFormIsAmountInSats,
    selectBuyFormNetworkSymbol,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import { tradingBuyActions } from '../../reducers/buyReducer';
import { getNetworkDecimalsWithFallback } from '../../utils';

export const prepareBuyFormListenerMiddleware = () => {
    const listener = createListenerMiddleware<BuyFormSelectorState>();

    listener.startListening({
        matcher: isAnyOf(
            buyFormActions.assetChanged,
            buyFormActions.fiatCurrencyChanged,
            buyFormActions.countryChanged,
            buyFormActions.countrySubdivisionChanged,
        ),
        effect: (_action, api) => {
            api.dispatch(tradingBuyActions.setAmountLimits(undefined));
        },
    });

    listener.startListening({
        actionCreator: setBitcoinAmountUnits,
        effect: (_action, api) => {
            const isAmountInSats = selectBuyFormIsAmountInSats(api.getState());

            if (isAmountInSats === selectBuyFormIsAmountInSats(api.getOriginalState())) {
                return;
            }

            api.dispatch(
                buyFormActions.cryptoAmountUnitChanged({
                    isAmountInSats,
                    networkDecimals: getNetworkDecimalsWithFallback(
                        selectBuyFormNetworkSymbol(api.getState()),
                    ),
                }),
            );
        },
    });

    return listener.middleware;
};
