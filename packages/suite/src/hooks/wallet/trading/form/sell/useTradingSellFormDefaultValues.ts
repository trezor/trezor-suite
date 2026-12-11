import { useMemo } from 'react';

import { type CryptoId } from 'invity-api';

import { selectIsTorEnabled } from '@suite/tor';
import {
    TRADING_DEFAULT_PAYMENT_METHOD,
    type TradingCountryCode,
    buildTradingBaseCurrencyOptionFromFiat,
    buildTradingFiatOption,
    getDefaultCountry,
    getDefaultCountrySubdivision,
    getSupportedFiatCurrencyWithFallback,
    regional,
} from '@suite-common/trading';
import { DEFAULT_PAYMENT, DEFAULT_VALUES } from '@suite-common/wallet-constants';
import { selectBaseCurrency } from '@suite-common/wallet-core';
import { type AccountKey, type FormState } from '@suite-common/wallet-types';
import { type Output } from '@trezor/network-module-suite-common-types';

import { useSelector } from '#src/hooks/suite/useSelector';
import { type TradingSellFormDefaultValuesProps } from '#src/types/trading/tradingForm';
import { resolveAddressAndToken } from '#src/utils/wallet/trading/tradingUtils';

import { useTradingDefaultSellAsset } from '../common/useTradingDefaultSellAsset';

export const useTradingSellFormDefaultValues = (
    accountKey: AccountKey | undefined,
    cryptoId: CryptoId | undefined,
    sellCatalogCountry: TradingCountryCode | undefined,
    sellCatalogCountrySubdivision?: string,
): TradingSellFormDefaultValuesProps => {
    const isTorEnabled = useSelector(selectIsTorEnabled);

    const { account, defaultAsset } = useTradingDefaultSellAsset({
        accountKey,
        cryptoId,
    });
    const country = !isTorEnabled ? sellCatalogCountry : regional.UNKNOWN_COUNTRY;
    const countrySubdivision = !isTorEnabled ? sellCatalogCountrySubdivision : undefined;
    const defaultCountry = useMemo(() => getDefaultCountry(country), [country]);

    const defaultSubdivision = useMemo(
        () => getDefaultCountrySubdivision(countrySubdivision),
        [countrySubdivision],
    );

    const { address, token } = resolveAddressAndToken(account, defaultAsset?.contractAddress);

    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const defaultCurrency = useMemo(
        () => buildTradingFiatOption(getSupportedFiatCurrencyWithFallback(baseCurrencyCode)),
        [baseCurrencyCode],
    );
    const defaultPayment: Output = useMemo(
        () => ({
            ...DEFAULT_PAYMENT,
            currency: buildTradingBaseCurrencyOptionFromFiat(defaultCurrency.value),
            address,
            token,
        }),
        [defaultCurrency, address, token],
    );
    const defaultFormState: FormState = useMemo(
        () => ({
            ...DEFAULT_VALUES,
            selectedUtxos: [],
            options: ['broadcast'],
            outputs: [defaultPayment],
        }),
        [defaultPayment],
    );
    const defaultValues = useMemo(
        () => ({
            ...defaultFormState,
            sendCryptoSelect: defaultAsset,
            countrySelect: defaultCountry,
            countrySubdivisionSelect: defaultSubdivision,
            paymentMethod: { value: TRADING_DEFAULT_PAYMENT_METHOD, label: '' },
            amountInCrypto: true,
        }),
        [defaultFormState, defaultAsset, defaultCountry, defaultSubdivision],
    );

    return { defaultValues };
};
