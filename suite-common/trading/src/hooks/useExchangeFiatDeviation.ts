import { type CryptoId } from 'invity-api';

import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';

import { useTradingFiatValues } from './useTradingFiatValues';

const FIAT_DEVIATION_THRESHOLD_RATIO = 0.1;
const FIAT_DEVIATION_HIGH_THRESHOLD_RATIO = 0.2;

type ExchangeFiatDeviationProps = {
    sendCryptoId?: CryptoId;
    sendAmount?: string;
    receiveCryptoId?: CryptoId;
    receiveAmount?: string;
    fiatCurrency?: BaseCurrencyCode;
};

export type FiatDeviationResult = {
    deviation: number;
    exceedsThreshold: boolean;
    exceedsHighThreshold: boolean;
};

export const useExchangeFiatDeviation = ({
    sendCryptoId,
    sendAmount,
    receiveCryptoId,
    receiveAmount,
    fiatCurrency,
}: ExchangeFiatDeviationProps): FiatDeviationResult | null => {
    const sendFiat = useTradingFiatValues({
        cryptoId: sendCryptoId,
        fiatCurrency,
        amount: sendAmount,
    });

    const receiveFiat = useTradingFiatValues({
        cryptoId: receiveCryptoId,
        fiatCurrency,
        amount: receiveAmount,
    });

    const sendFiatValue = sendFiat?.fiatValue;
    const receiveFiatValue = receiveFiat?.fiatValue;

    // The send value divides the deviation, while receiving nothing is a full 100% deviation.
    if (
        !sendFiatValue?.isFinite() ||
        !sendFiatValue.gt(0) ||
        !receiveFiatValue?.isFinite() ||
        receiveFiatValue.lt(0)
    ) {
        return null;
    }

    const deviation = sendFiatValue.minus(receiveFiatValue).div(sendFiatValue).toNumber();

    return {
        deviation,
        exceedsThreshold: deviation >= FIAT_DEVIATION_THRESHOLD_RATIO,
        exceedsHighThreshold: deviation >= FIAT_DEVIATION_HIGH_THRESHOLD_RATIO,
    };
};
