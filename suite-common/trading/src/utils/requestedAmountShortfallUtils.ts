import { type CryptoId } from 'invity-api';

import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { BigNumber } from '@trezor/utils';

export type RequestedAmountShortfall = {
    shortfallRatio: number;
    fiatShortfall?: {
        amount: number;
        currency: BaseCurrencyCode;
    };
    cryptoShortfall?: {
        amount: string;
        cryptoId: CryptoId;
    };
};

type GetRequestedAmountShortfallParams = {
    requestedAmount: string | undefined;
    quoteAmount: string | undefined;
    cryptoId?: CryptoId;
    fiatCurrency?: BaseCurrencyCode;
};

const parsePositiveNumber = (value: string): number | null => {
    const parsedValue = Number(value);

    return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : null;
};

export const getRequestedAmountShortfall = ({
    requestedAmount,
    quoteAmount,
    cryptoId,
    fiatCurrency,
}: GetRequestedAmountShortfallParams): RequestedAmountShortfall | null => {
    if (!requestedAmount || !quoteAmount) {
        return null;
    }

    const requestedAmountNumber = parsePositiveNumber(requestedAmount);
    const quoteAmountNumber = parsePositiveNumber(quoteAmount);

    if (
        requestedAmountNumber === null ||
        quoteAmountNumber === null ||
        quoteAmountNumber >= requestedAmountNumber
    ) {
        return null;
    }

    const amountShortfall = requestedAmountNumber - quoteAmountNumber;
    const shortfallRatio = amountShortfall / requestedAmountNumber;

    if (cryptoId) {
        return {
            shortfallRatio,
            cryptoShortfall: {
                amount: new BigNumber(requestedAmount).minus(quoteAmount).toString(),
                cryptoId,
            },
        };
    }

    if (!fiatCurrency) {
        return null;
    }

    return {
        shortfallRatio,
        fiatShortfall: { amount: amountShortfall, currency: fiatCurrency },
    };
};
