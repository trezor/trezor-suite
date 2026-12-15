import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';

import type { SellFiatTrade } from 'invity-api';

import {
    type TradingAmountLimitProps,
    selectTradingSellAmountLimits,
    selectTradingSellQuotesRequest,
    selectValidTradingSellQuotes,
} from '@suite-common/trading';
import { getNetwork } from '@suite-common/wallet-config';
import { type WalletSettingsRootState, selectIsAmountInSats } from '@suite-common/wallet-core';
import { convertAmountUnitsToSubunits } from '@suite-common/wallet-utils';
import { useForm, useWatch } from '@suite-native/forms';
import { truncateDecimals } from '@suite-native/helpers';
import { useTranslate } from '@suite-native/intl';
import { getSymbolFromTradeableAsset } from '@suite-native/trading-atoms';
import { MAX_CRYPTO_DECIMALS, MAX_FIAT_DECIMALS } from '@suite-native/trading-consts';
import { selectSellSelectedSendAccount, sellActions } from '@suite-native/trading-state';
import {
    type SellFormType,
    type SellFormValidatedValues,
    type SellFormValues,
} from '@suite-native/trading-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSellFormDefaultValues } from './useSellCatalogSelectors';
import { sellFormValidationSchema } from '../../utils/sell/sellFormValidationSchema';
import { type TradingFormWithMetadata } from '../general/form/tradingFormTypes';
import { useContextForTradingForm } from '../general/form/useContextForTradingForm';
import { useCountryChangeEffect } from '../general/form/useCountryChangeEffect';
import { useProviderMetadataChangeEffect } from '../general/form/useProviderMetadataChangeEffect';
import { useSendAccountAssetBalance } from '../general/form/useSendAccountAssetBalance';
import { useSendAccountChangeEffect } from '../general/form/useSendAccountChangeEffect';

const useSellQuotesChangeEffect = ({ getValues, setValue }: SellFormType) => {
    const quotes = useSelector(selectValidTradingSellQuotes);

    useEffect(() => {
        if (quotes.length === 0) {
            setValue('quote', undefined);

            return;
        }

        const currentQuote = getValues('quote');
        let quoteCandidates: SellFiatTrade[] = [];

        if (currentQuote) {
            quoteCandidates = quotes.filter(
                ({ paymentMethod, exchange }) =>
                    paymentMethod === currentQuote.paymentMethod &&
                    exchange === currentQuote.exchange,
            );

            if (quoteCandidates.length === 0) {
                quoteCandidates = quotes.filter(
                    ({ paymentMethod }) => paymentMethod === currentQuote.paymentMethod,
                );
            }
        }

        if (quoteCandidates.length === 0) {
            quoteCandidates = quotes.filter(
                ({ paymentMethod }) => paymentMethod === 'bankTransfer',
            );
        }

        if (quoteCandidates.length === 0) {
            quoteCandidates = quotes;
        }

        setValue('quote', quoteCandidates[0]);
    }, [quotes, getValues, setValue]);
};

const useSellQuoteChangeEffect = ({ control, getValues, setValue }: SellFormType) => {
    const [sendAsset, quote] = useWatch({ control, name: ['sendAsset', 'quote'] });
    const symbol = getSymbolFromTradeableAsset(sendAsset);

    const isAmountInSats = useSelector((state: WalletSettingsRootState) =>
        selectIsAmountInSats(state, symbol),
    );

    useEffect(() => {
        const [amountInCrypto, fiatValue, cryptoValue] = getValues([
            'amountInCrypto',
            'fiatStringAmount',
            'cryptoStringAmount',
        ]);
        const truncatedFiatAmount = truncateDecimals(quote?.fiatStringAmount, MAX_FIAT_DECIMALS);

        const truncatedCryptoAmount = truncateDecimals(
            quote?.cryptoStringAmount,
            MAX_CRYPTO_DECIMALS,
        );

        if (amountInCrypto && fiatValue !== truncatedFiatAmount) {
            setValue('fiatStringAmount', truncatedFiatAmount);
        }

        if (!amountInCrypto && cryptoValue !== truncatedCryptoAmount) {
            const value =
                isAmountInSats && truncatedCryptoAmount && symbol
                    ? convertAmountUnitsToSubunits(
                          truncatedCryptoAmount,
                          getNetwork(symbol).decimals,
                      )
                    : truncatedCryptoAmount;
            setValue('cryptoStringAmount', value, { shouldValidate: true });
        }
    }, [quote, isAmountInSats, symbol, getValues, setValue]);
};

type UseValidationsParams = {
    form: SellFormType;
    limits: TradingAmountLimitProps | undefined;
    balance: string | undefined;
    maxSpendableAmount: string | undefined;
};

const useValidations = ({
    form: { trigger, setValue },
    limits,
    balance,
    maxSpendableAmount,
}: UseValidationsParams) => {
    const { translate } = useTranslate();
    const quotes = useSelector(selectValidTradingSellQuotes);
    const quoteRequest = useSelector(selectTradingSellQuotesRequest);

    const generalAlertMsg =
        !quoteRequest || quotes.length > 0 || limits
            ? undefined
            : translate('moduleTrading.validators.noQuotes');

    useEffect(() => {
        trigger(['cryptoStringAmount', 'fiatStringAmount']);
    }, [limits, balance, maxSpendableAmount, trigger]);

    useEffect(() => {
        setValue('generalAlert', generalAlertMsg);
    }, [generalAlertMsg, setValue]);
};

export const useSellForm = (): TradingFormWithMetadata<SellFormType> => {
    const defaultValues = useSellFormDefaultValues();
    const limits = useSelector(selectTradingSellAmountLimits);
    const {
        context,
        setBalance,
        setSendNetworkSymbol,
        setSendAssetSymbol,
        setContractAddress,
        setAccountKey,
    } = useContextForTradingForm(limits);

    const form = useForm<SellFormValues, object, SellFormValidatedValues>({
        defaultValues,
        validation: sellFormValidationSchema,
        context,
    });

    const { control, getValues, setValue } = form;
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        const defaultFiatCurrency = defaultValues.fiatCurrency;
        if (!defaultFiatCurrency || defaultFiatCurrency === getValues('fiatCurrency')) {
            return;
        }

        setValue('fiatCurrency', defaultFiatCurrency);
        dispatch(sellActions.fiatCurrencyChanged());
    }, [defaultValues.fiatCurrency, dispatch, getValues, setValue]);

    const onSendAssetCleared = useCallback(() => {
        form.setValue('cryptoStringAmount', undefined, { shouldValidate: true });
        form.setValue('cryptoBaseCurrencyStringAmount', undefined);
        dispatch(sellActions.sendAssetChanged());
    }, [dispatch, form]);

    useSendAccountChangeEffect(form.setValue, selectSellSelectedSendAccount, onSendAssetCleared);
    useSendAccountAssetBalance({
        control,
        setBalance,
        setSendNetworkSymbol,
        setSendAssetSymbol,
        setContractAddress,
        setAccountKey,
    });
    useSellQuotesChangeEffect(form);
    useSellQuoteChangeEffect(form);
    useValidations({
        form,
        limits,
        balance: context.balance,
        maxSpendableAmount: context.maxSpendableAmount,
    });
    useCountryChangeEffect(control);
    useProviderMetadataChangeEffect(control, 'sell');

    const { formState } = form;

    return { ...form, formState, metadata: { maxSpendableAmount: context.maxSpendableAmount } };
};
