import { useSelector } from 'react-redux';

import type { CryptoId } from 'invity-api';

import { useTradingFiatValues as useCommonTradingFiatValues } from '@suite-common/trading';
import { selectBaseCurrency } from '@suite-common/wallet-core';

export const useTradingFiatValues = (
    amount: string | undefined,
    cryptoId: CryptoId | undefined,
) => {
    const fiatCurrency = useSelector(selectBaseCurrency);

    return useCommonTradingFiatValues({ fiatCurrency, cryptoId, amount });
};
