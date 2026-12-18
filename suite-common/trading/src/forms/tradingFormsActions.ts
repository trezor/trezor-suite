import { createAction } from '@reduxjs/toolkit';

import { type TradingAmountInputSource, type TradingType } from '../types';

export type QuotesReceivedPayload = {
    type: TradingType;
    count: number;
    input: TradingAmountInputSource;
};

export const quotesReceived = createAction<QuotesReceivedPayload>('tradingForms/quotesReceived');
