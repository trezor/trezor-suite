import { useSelector } from 'react-redux';

import type { CryptoId } from 'invity-api';

import { useTradingFiatValues as useCommonTradingFiatValues } from '@suite-common/trading';
import { selectBaseCurrency } from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';

export const useTradingFiatValues = (
    amount: string | undefined,
    cryptoId: CryptoId | undefined,
) => {
    const fiatCurrency = useSelector(selectBaseCurrency);

    const ret = useCommonTradingFiatValues({
        fiatCurrency,
        cryptoId,
        amount,
    });

    if (!ret) {
        return null;
    }

    const { fiatValue } = ret;

    return {
        ...ret,
        baseCurrencyAmount: fiatValue
            ? asBaseCurrencyAmount(fiatValue.decimalPlaces(2))
            : undefined,
    };
};
