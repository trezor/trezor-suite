import type { BuyTradeStatus, ExchangeTradeStatus, SellTradeStatus } from 'invity-api';

import { type TradingTransaction, tradeFinalStatuses } from '@suite-common/trading';
import { exhaustive } from '@trezor/type-utils';

export const getBuyTradeStatusStep = (tradeStatus: BuyTradeStatus | undefined) => {
    if (!tradeStatus) {
        return undefined;
    }
    switch (tradeStatus) {
        case 'SUBMITTED':
        case 'WAITING_FOR_USER':
            return 'waiting';
        case 'APPROVAL_PENDING':
            return 'processing';
        case 'SUCCESS':
            return 'success';
        case 'ERROR':
        case 'BLOCKED':
            return 'error';
        default:
            return undefined;
    }
};

const getExchangeTradeStatusStep = (tradeStatus: ExchangeTradeStatus | undefined) => {
    if (!tradeStatus) {
        return undefined;
    }
    switch (tradeStatus) {
        case 'CONVERTING':
            return 'converting';
        case 'KYC':
            return 'kyc';
        case 'ERROR':
            return 'error';
        case 'SUCCESS':
            return 'success';

        default: {
            if (!tradeFinalStatuses['exchange'].includes(tradeStatus)) {
                return 'sending';
            }

            return undefined;
        }
    }
};

const getSellTradeStatusStep = (tradeStatus: SellTradeStatus | undefined) => {
    if (!tradeStatus) {
        return undefined;
    }
    switch (tradeStatus) {
        case 'SUCCESS':
            return 'success';
        default: {
            return tradeFinalStatuses['sell'].includes(tradeStatus) ? 'error' : 'pending';
        }
    }
};

export const getTradeStatusStep = (trade: TradingTransaction | undefined) => {
    if (!trade) {
        return undefined;
    }

    const { tradeType } = trade;
    switch (tradeType) {
        case 'buy':
            return getBuyTradeStatusStep(trade.data.status);
        case 'exchange':
            return getExchangeTradeStatusStep(trade.data.status);
        case 'sell':
            return getSellTradeStatusStep(trade.data.status);

        default:
            return exhaustive(tradeType);
    }
};

export type TradeStatusStep = ReturnType<typeof getTradeStatusStep>;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;

const formatErrorCode = (code: string) => `[${code}]`;

export const getErrorStrFromThunkRejectedValue = (rejectedValue: unknown): string => {
    if (typeof rejectedValue === 'string') {
        return rejectedValue;
    }

    if (rejectedValue instanceof Error) {
        return rejectedValue.message;
    }

    if (!isObject(rejectedValue)) {
        return 'Unknown error';
    }

    // RTK sets the error of an action rejected with a value to a generic "Rejected", so the
    // payload is what says why it failed.
    if (rejectedValue.payload !== undefined) {
        return getErrorStrFromThunkRejectedValue(rejectedValue.payload);
    }

    const { error } = rejectedValue;

    if (typeof error === 'string') {
        return formatErrorCode(error);
    }

    if (isObject(error)) {
        if (typeof error.error === 'string') {
            return formatErrorCode(error.error);
        }

        if (typeof error.message === 'string') {
            return error.message;
        }
    }

    return 'Unknown error';
};
