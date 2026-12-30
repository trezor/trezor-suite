import { type Dispatch, createListenerMiddleware } from '@reduxjs/toolkit';

import { type BuyFormSelectorState } from './buy/buyFormSelectors';
import {
    type BuyQuotesListenerReceiveSelectors,
    startBuyQuotesListening,
} from './buy/buyQuotesListener';
import { type TradingFormsListenerDeps } from './quotesRequestListener';
import { type SellFormSelectorState } from './sell/sellFormSelectors';
import { startSellQuotesListening } from './sell/sellQuotesListener';

export const prepareTradingFormsListenerMiddleware = <TBuyState extends BuyFormSelectorState>(
    getExtra: () => TradingFormsListenerDeps | null,
    buyReceiveSelectors: BuyQuotesListenerReceiveSelectors<TBuyState>,
) => {
    const tradingFormsListenerMiddleware = createListenerMiddleware<
        TBuyState & SellFormSelectorState,
        Dispatch
    >();

    startBuyQuotesListening(tradingFormsListenerMiddleware, getExtra, buyReceiveSelectors);
    startSellQuotesListening(tradingFormsListenerMiddleware, getExtra);

    return tradingFormsListenerMiddleware.middleware;
};
