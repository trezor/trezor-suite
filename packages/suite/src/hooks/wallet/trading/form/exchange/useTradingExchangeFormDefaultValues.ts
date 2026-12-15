import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { type CryptoId } from 'invity-api';

import { type DeviceKey } from '@suite-common/suite-types';
import {
    TRADING_DEFAULT_CRYPTO_CURRENCY,
    TRADING_EXCHANGE_COMPARATOR_KYC_FILTER,
    TRADING_EXCHANGE_COMPARATOR_KYC_FILTER_ALL,
    TRADING_EXCHANGE_COMPARATOR_RATE_FILTER,
    TRADING_EXCHANGE_COMPARATOR_RATE_FILTER_ALL,
    TRADING_EXCHANGE_FORM,
    TRADING_EXCHANGE_FORM_CEX,
    TRADING_EXCHANGE_RATE,
    TRADING_EXCHANGE_RATE_FLOATING,
    type TradingExchangeFormType,
    type TradingExchangeKycFilter,
    type TradingExchangeRateFilter,
    type TradingExchangeRateType,
    buildTradingBaseCurrencyOptionFromFiat,
    buildTradingFiatOption,
    getCryptoId,
    getSupportedFiatCurrencyWithFallback,
    selectTradingCoins,
    useTradingAssets,
} from '@suite-common/trading';
import { DEFAULT_PAYMENT, DEFAULT_VALUES } from '@suite-common/wallet-constants';
import { selectBaseCurrency, selectVisibleDeviceAccounts } from '@suite-common/wallet-core';
import { type AccountKey, type FormState } from '@suite-common/wallet-types';
import { type Output } from '@trezor/network-module-suite-common-types';

import { resolveAddressAndToken } from '#src/utils/wallet/trading/tradingUtils';

import { useTradingDefaultSellAsset } from '../common/useTradingDefaultSellAsset';

export const useTradingExchangeFormDefaultValues = (
    accountKey: AccountKey | undefined,
    cryptoId: CryptoId | undefined,
    receiveCryptoId: CryptoId | undefined,
    deviceKey: DeviceKey | undefined,
) => {
    const baseCurrencyCode = useSelector(selectBaseCurrency);

    const defaultCurrency = useMemo(
        () =>
            // Here, we are using BaseCurrency as a way how to determine the users preferred Sell/Buy currency,
            // however, they may not be available (or it is 'btc'). In that case, we fall back to 'usd'
            buildTradingFiatOption(getSupportedFiatCurrencyWithFallback(baseCurrencyCode)),
        [baseCurrencyCode],
    );
    const { account, defaultAsset } = useTradingDefaultSellAsset({ accountKey, cryptoId });
    const { address, token } = resolveAddressAndToken(account, defaultAsset?.contractAddress);

    const { createAssetOptionFromCryptoId } = useTradingAssets();
    const coins = useSelector(selectTradingCoins);
    const hasDefaultReceiveAccount = useSelector(
        (state: Parameters<typeof selectVisibleDeviceAccounts>[0]) =>
            selectVisibleDeviceAccounts(state, deviceKey).some(
                visibleAccount => visibleAccount.symbol === TRADING_DEFAULT_CRYPTO_CURRENCY,
            ),
    );
    const defaultReceiveAsset = useMemo(() => {
        void coins;

        if (receiveCryptoId !== undefined && receiveCryptoId !== defaultAsset?.id) {
            const receiveAsset = createAssetOptionFromCryptoId(receiveCryptoId);

            if (receiveAsset.id === receiveCryptoId) {
                return receiveAsset;
            }
        }

        const defaultReceiveCryptoId = getCryptoId(TRADING_DEFAULT_CRYPTO_CURRENCY);

        if (!hasDefaultReceiveAccount || defaultAsset?.id === defaultReceiveCryptoId) {
            return null;
        }

        return createAssetOptionFromCryptoId(defaultReceiveCryptoId);
    }, [
        coins,
        createAssetOptionFromCryptoId,
        defaultAsset?.id,
        hasDefaultReceiveAccount,
        receiveCryptoId,
    ]);

    const defaultPayment: Output = useMemo(
        () => ({
            ...DEFAULT_PAYMENT,
            currency: buildTradingBaseCurrencyOptionFromFiat(defaultCurrency.value),
            address,
            token,
        }),
        [address, defaultCurrency, token],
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
            amountInCrypto: true,
            sendCryptoSelect: defaultAsset,
            receiveCryptoSelect: defaultReceiveAsset,
            receiveAddress: undefined,
            // Load-bearing widening: without the assertions these literal constants widen to
            // `string` in the object literal and defaultValues no longer satisfies the form's
            // union field types; the lint rule mis-reports the assertions as no-ops.
            /* eslint-disable @typescript-eslint/no-unnecessary-type-assertion */
            [TRADING_EXCHANGE_RATE]: TRADING_EXCHANGE_RATE_FLOATING as TradingExchangeRateType,
            [TRADING_EXCHANGE_FORM]: TRADING_EXCHANGE_FORM_CEX as TradingExchangeFormType,
            [TRADING_EXCHANGE_COMPARATOR_KYC_FILTER]:
                TRADING_EXCHANGE_COMPARATOR_KYC_FILTER_ALL as TradingExchangeKycFilter,
            [TRADING_EXCHANGE_COMPARATOR_RATE_FILTER]:
                TRADING_EXCHANGE_COMPARATOR_RATE_FILTER_ALL as TradingExchangeRateFilter,
            /* eslint-enable @typescript-eslint/no-unnecessary-type-assertion */
        }),
        [defaultAsset, defaultFormState, defaultReceiveAsset],
    );

    return { defaultValues };
};
