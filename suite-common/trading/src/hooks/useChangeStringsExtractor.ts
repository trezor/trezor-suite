import { type CryptoAmountFormatterFormatStyle, useFormatters } from '@suite-common/formatters';
import { type BaseCurrencyAmount, asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { BigNumber } from '@trezor/utils';

import { useFormatCryptoValue } from './useFormatCryptoValue';
import type { TradingTradeType } from '../types';
import { type TradeOperationData, getTradeOperationData } from '../utils/tradeOperationUtils';

export type UseChangeStringsExtractorParams = {
    formatStyle?: CryptoAmountFormatterFormatStyle;
};

export const useChangeStringsExtractor = (
    trade: TradingTradeType | undefined,
    { formatStyle }: UseChangeStringsExtractorParams = {},
): TradeOperationData & {
    fromStringValue: string | undefined;
    toStringValue: string | undefined;
} => {
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const formatCryptoValue = useFormatCryptoValue({ formatStyle });

    const tradeOperationData = getTradeOperationData(trade);
    const { fromValue, fromCurrency, toValue, toCurrency, isFromCrypto, isToCrypto } =
        tradeOperationData;

    const formatFiatValue = (
        value: BaseCurrencyAmount | undefined,
        currency: string | undefined,
        fractionDigits?: number,
    ) => {
        if (value === undefined) {
            return undefined;
        }

        return (
            BaseCurrencyAmountFormatter.format(value, {
                currency,
                minimumFractionDigits: fractionDigits,
                maximumFractionDigits: fractionDigits,
            }) ?? undefined
        );
    };

    const fromStringValue = isFromCrypto
        ? formatCryptoValue(fromValue, fromCurrency)
        : formatFiatValue(
              fromValue !== undefined ? asBaseCurrencyAmount(new BigNumber(fromValue)) : undefined,
              fromCurrency,
          );

    const toStringValue = isToCrypto
        ? formatCryptoValue(toValue, toCurrency)
        : formatFiatValue(
              toValue !== undefined ? asBaseCurrencyAmount(new BigNumber(toValue)) : undefined,
              toCurrency,
          );

    return {
        ...tradeOperationData,
        fromStringValue,
        toStringValue,
    };
};
