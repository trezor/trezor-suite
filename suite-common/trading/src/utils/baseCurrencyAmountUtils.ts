import { type TokenAddress } from '@suite-common/tokens';
import { type CurrentRatesByKey, type TickerId } from '@suite-common/wallet-types';
import {
    getFiatRateKey,
    parseBaseCurrencyToFormattedCrypto,
    parseCryptoToFormattedBaseCurrency,
} from '@suite-common/wallet-utils';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { type TradingAmountInputSource } from '../types';
import { mapTestnetSymbol } from '../utils';

// TODO(native-sync): replace suite-native-app/module-trading/src/utils/general/baseCurrencyAmountUtils.ts
type GetBaseCurrencyAmountFromCryptoParams = {
    cryptoAmount: string | undefined;
    rate: number | undefined;
    symbol: NetworkSymbol;
    baseCurrency: BaseCurrencyCode;
    isAmountInSats: boolean;
    isBaseCurrencyInSats: boolean;
};

export const getBaseCurrencyAmountFromCrypto = ({
    cryptoAmount,
    rate,
    symbol,
    baseCurrency,
    isAmountInSats,
    isBaseCurrencyInSats,
}: GetBaseCurrencyAmountFromCryptoParams): string | undefined => {
    if (!cryptoAmount || !rate) {
        return undefined;
    }

    const baseCurrencyAmount = parseCryptoToFormattedBaseCurrency({
        areSatsDisplayed: isBaseCurrencyInSats,
        baseCurrencyToSats: isAmountInSats,
        symbol,
        value: new BigNumber(cryptoAmount),
        rate,
        baseCurrencyCode: baseCurrency,
    });

    return baseCurrencyAmount === null ? undefined : new BigNumber(baseCurrencyAmount).toFixed();
};

type GetCryptoAmountFromBaseCurrencyParams = {
    baseCurrencyAmount: string | undefined;
    rate: number | undefined;
    decimals: number;
    isAmountInSats: boolean;
    isBaseCurrencyInSats: boolean;
};

export const getCryptoAmountFromBaseCurrency = ({
    baseCurrencyAmount,
    rate,
    decimals,
    isAmountInSats,
    isBaseCurrencyInSats,
}: GetCryptoAmountFromBaseCurrencyParams): string | undefined => {
    if (!baseCurrencyAmount || !rate) {
        return undefined;
    }

    const cryptoAmount = parseBaseCurrencyToFormattedCrypto({
        areSatsDisplayed: isBaseCurrencyInSats,
        isCryptoInSats: isAmountInSats,
        value: new BigNumber(baseCurrencyAmount),
        rate,
        cryptoDecimals: decimals,
        roundingMode: BigNumber.ROUND_DOWN,
    });

    return cryptoAmount === null ? undefined : new BigNumber(cryptoAmount).toFixed();
};

type GetBaseCurrencyRateTickerParams = {
    networkSymbol: NetworkSymbol | undefined;
    contractAddress: TokenAddress | undefined;
};

export const getBaseCurrencyRateTicker = ({
    networkSymbol,
    contractAddress,
}: GetBaseCurrencyRateTickerParams): TickerId | undefined =>
    networkSymbol
        ? { symbol: mapTestnetSymbol(networkSymbol), tokenAddress: contractAddress }
        : undefined;

type BaseCurrencyConversion = {
    rate: number | undefined;
    symbol: NetworkSymbol;
    baseCurrency: BaseCurrencyCode;
    decimals: number;
    isAmountInSats: boolean;
    isBaseCurrencyInSats: boolean;
};

type GetBaseCurrencyConversionParams = {
    networkSymbol: NetworkSymbol | undefined;
    ticker: TickerId | undefined;
    baseCurrency: BaseCurrencyCode;
    decimals: number;
    isAmountInSats: boolean;
    isBaseCurrencyInSats: boolean;
    currentFiatRates: CurrentRatesByKey | undefined;
};

export const getBaseCurrencyConversion = ({
    networkSymbol,
    ticker,
    baseCurrency,
    decimals,
    isAmountInSats,
    isBaseCurrencyInSats,
    currentFiatRates,
}: GetBaseCurrencyConversionParams): BaseCurrencyConversion | undefined =>
    networkSymbol && ticker
        ? {
              rate: currentFiatRates?.[
                  getFiatRateKey(ticker.symbol, baseCurrency, ticker.tokenAddress)
              ]?.rate,
              symbol: networkSymbol,
              baseCurrency,
              decimals,
              isAmountInSats,
              isBaseCurrencyInSats,
          }
        : undefined;

type GetTradingFormAmountParams = {
    amount: string;
    amountInput: TradingAmountInputSource;
    conversion: BaseCurrencyConversion | undefined;
};

export const getTradingFormAmount = ({
    amount,
    amountInput,
    conversion,
}: GetTradingFormAmountParams): string => {
    if (amountInput !== 'base-currency') {
        return amount;
    }

    return conversion
        ? (getCryptoAmountFromBaseCurrency({ baseCurrencyAmount: amount, ...conversion }) ?? '')
        : '';
};

type GetTradingFormBaseCurrencyAmountParams = GetTradingFormAmountParams & {
    cryptoAmount: string;
};

export const getTradingFormBaseCurrencyAmount = ({
    amount,
    amountInput,
    cryptoAmount,
    conversion,
}: GetTradingFormBaseCurrencyAmountParams): string => {
    if (amountInput === 'base-currency') {
        return amount;
    }

    return conversion
        ? (getBaseCurrencyAmountFromCrypto({ cryptoAmount, ...conversion }) ?? '')
        : '';
};
