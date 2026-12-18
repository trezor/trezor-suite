import { type CryptoId } from 'invity-api';

import { useTranslation } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import {
    type TradingAmountError,
    formatTradingCryptoLimit,
    formatTradingFiatLimit,
    useFormatCryptoValue,
} from '@suite-common/trading';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { getAmountErrorMessage } from '../utils/getAmountErrorMessage';

type UseAmountErrorMessageParams = {
    amountError: TradingAmountError | undefined;
    fiatCurrency: string;
    cryptoId: CryptoId;
    networkSymbol: NetworkSymbol | undefined;
    isAmountInSats: boolean;
};

export const useAmountErrorMessage = ({
    amountError,
    fiatCurrency,
    cryptoId,
    networkSymbol,
    isAmountInSats,
}: UseAmountErrorMessageParams) => {
    const { translationString } = useTranslation();
    const { BaseCurrencyAmountFormatter, CryptoAmountFormatter } = useFormatters();
    const formatCryptoValue = useFormatCryptoValue();

    if (!amountError) {
        return undefined;
    }

    return getAmountErrorMessage(amountError, {
        translationString,
        formatFiatAmount: amount =>
            formatTradingFiatLimit({ amount, fiatCurrency, BaseCurrencyAmountFormatter }),
        formatCryptoAmount: amount =>
            formatTradingCryptoLimit({
                amount,
                networkSymbol,
                isAmountInSats,
                CryptoAmountFormatter,
                formatUnits: units => formatCryptoValue(units, cryptoId),
            }),
    });
};
