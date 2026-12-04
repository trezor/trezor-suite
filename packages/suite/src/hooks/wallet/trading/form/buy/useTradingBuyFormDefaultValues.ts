import { useMemo } from 'react';

import { type CryptoId } from 'invity-api';

import { selectIsTorEnabled } from '@suite/tor';
import {
    TRADING_DEFAULT_PAYMENT_METHOD,
    type TradingBuyCatalog,
    buildTradingFiatOption,
    getDefaultCountry,
    getDefaultCountrySubdivision,
    getSupportedFiatCurrencyWithFallback,
    regional,
    selectTradingCoins,
    toTradingCountryCode,
    useTradingAssets,
} from '@suite-common/trading';
import { selectBaseCurrency } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';
import { type TradingBuyFormDefaultValuesProps } from '#src/types/trading/tradingForm';

export const useTradingBuyFormDefaultValues = (
    cryptoId: CryptoId | undefined,
    buyCatalog: TradingBuyCatalog | undefined,
): TradingBuyFormDefaultValuesProps => {
    const isTorEnabled = useSelector(selectIsTorEnabled);
    const coins = useSelector(selectTradingCoins);
    const { createAssetOptionFromCryptoId } = useTradingAssets();

    const country = !isTorEnabled ? buyCatalog?.buyInfo.country : regional.UNKNOWN_COUNTRY;
    const subdivision = !isTorEnabled ? buyCatalog?.buyInfo.subdivision : undefined;
    const defaultCountry = useMemo(
        () => getDefaultCountry(toTradingCountryCode(country)),
        [country],
    );

    const defaultSubdivision = useMemo(
        () => getDefaultCountrySubdivision(subdivision),
        [subdivision],
    );

    const defaultCrypto = useMemo(() => {
        // coins is read via ref inside createAssetOptionFromCryptoId (stable callback);
        // referencing it here keeps the linter active while ensuring recompute after API load.
        void coins;

        return createAssetOptionFromCryptoId(cryptoId);
    }, [createAssetOptionFromCryptoId, cryptoId, coins]);

    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const suggestedFiatCurrency = getSupportedFiatCurrencyWithFallback(baseCurrencyCode);
    const defaultCurrency = useMemo(
        () => buildTradingFiatOption(suggestedFiatCurrency),
        [suggestedFiatCurrency],
    );
    const defaultValues = useMemo(
        () => ({
            fiatInput: undefined,
            cryptoInput: undefined,
            currencySelect: defaultCurrency,
            cryptoSelect: defaultCrypto,
            countrySelect: defaultCountry,
            countrySubdivisionSelect: defaultSubdivision,
            paymentMethod: { value: TRADING_DEFAULT_PAYMENT_METHOD, label: '' },
            provider: undefined,
            amountInCrypto: false,
            receiveAddress: undefined,
        }),
        [defaultCountry, defaultCrypto, defaultCurrency, defaultSubdivision],
    );

    return { defaultValues };
};
