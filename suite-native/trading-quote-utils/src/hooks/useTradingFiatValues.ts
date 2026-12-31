import { useSelector } from 'react-redux';

import type { CryptoId } from 'invity-api';

import {
    cryptoIdToNetworkSymbol,
    useTradingFiatValues as useCommonTradingFiatValues,
} from '@suite-common/trading';
import {
    type WalletSettingsRootState,
    selectBaseCurrency,
    selectIsAmountInSats,
} from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';

export const useTradingFiatValues = (
    amount: string | undefined,
    cryptoId: CryptoId | undefined,
) => {
    const symbol = cryptoIdToNetworkSymbol(cryptoId);
    const shouldSendInSats = useSelector((state: WalletSettingsRootState) =>
        selectIsAmountInSats(state, symbol),
    );
    const fiatCurrency = useSelector(selectBaseCurrency);

    const ret = useCommonTradingFiatValues({
        shouldSendInSats,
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
