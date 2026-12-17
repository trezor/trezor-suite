import { type Formatters } from '@suite-common/formatters';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

type FormatTradingFiatLimitParams = {
    amount: string;
    fiatCurrency: string;
    BaseCurrencyAmountFormatter: Formatters['BaseCurrencyAmountFormatter'];
};

export const formatTradingFiatLimit = ({
    amount,
    fiatCurrency,
    BaseCurrencyAmountFormatter,
}: FormatTradingFiatLimitParams): string =>
    BaseCurrencyAmountFormatter.format(asBaseCurrencyAmount(new BigNumber(amount)), {
        currency: fiatCurrency,
    }) ?? amount;

type FormatTradingCryptoLimitParams = {
    amount: string;
    networkSymbol: NetworkSymbol | undefined;
    isAmountInSats: boolean;
    CryptoAmountFormatter: Formatters['CryptoAmountFormatter'];
    formatUnits: (amount: string) => string | undefined;
};

export const formatTradingCryptoLimit = ({
    amount,
    networkSymbol,
    isAmountInSats,
    CryptoAmountFormatter,
    formatUnits,
}: FormatTradingCryptoLimitParams): string =>
    isAmountInSats && networkSymbol
        ? CryptoAmountFormatter.format(amount, { symbol: networkSymbol, isBalance: true })
        : (formatUnits(amount) ?? amount);
