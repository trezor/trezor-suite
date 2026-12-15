import { useCallback, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

import type { ExchangeTrade } from 'invity-api';

import {
    type TradingExchangeAmountLimitProps,
    exchangeThunks,
    requiresTokenApproval,
    selectTradingExchangeAmountLimits,
    selectTradingExchangeQuotes,
    selectTradingExchangeQuotesRequest,
    useGroupedExchangeQuotes,
    useTradingExchangeProviders,
} from '@suite-common/trading';
import { getNetwork } from '@suite-common/wallet-config';
import { type WalletSettingsRootState, selectIsAmountInSats } from '@suite-common/wallet-core';
import { convertAmountUnitsToSubunits } from '@suite-common/wallet-utils';
import { useForm, useWatch } from '@suite-native/forms';
import { useTranslate } from '@suite-native/intl';
import { getSymbolFromTradeableAsset } from '@suite-native/trading-atoms';
import {
    exchangeActions,
    selectExchangeSelectedReceiveAccount,
    selectExchangeSelectedSendAccount,
} from '@suite-native/trading-state';
import type {
    ExchangeFormType,
    ExchangeFormValidatedValues,
    ExchangeFormValues,
} from '@suite-native/trading-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useBitcoinExchangeMaxSpendableAmount } from './useBitcoinExchangeMaxSpendableAmount';
import { exchangeFormValidationSchema } from '../../utils/exchange/exchangeFormValidationSchema';
import { setExchangeSendCryptoAmount } from '../../utils/exchange/exchangeSendAmountUtils';
import { type TradingFormWithMetadata } from '../general/form/tradingFormTypes';
import { useContextForTradingForm } from '../general/form/useContextForTradingForm';
import { useProviderMetadataChangeEffect } from '../general/form/useProviderMetadataChangeEffect';
import { useReceiveAccountChangeEffect } from '../general/form/useReceiveAccountChangeEffect';
import { useReceiveAccountPreselectionEffect } from '../general/form/useReceiveAccountPreselectionEffect';
import { useSendAccountAssetBalance } from '../general/form/useSendAccountAssetBalance';
import { useSendAccountChangeEffect } from '../general/form/useSendAccountChangeEffect';

const useExchangeQuotesChangeEffect = ({ getValues, setValue }: ExchangeFormType) => {
    const providers = useTradingExchangeProviders();
    const quoteGroups = useGroupedExchangeQuotes();

    useEffect(() => {
        const setQuote = (quote: ExchangeTrade | undefined) => setValue('quote', quote);

        const currentQuote = getValues('quote');

        let bestQuote: ExchangeTrade | undefined;

        if (currentQuote) {
            const { exchange = '', isDex } = currentQuote;
            const { isFixedRate } = providers?.[exchange] || {};

            let candidateQuotes: ExchangeTrade[];

            if (isDex) {
                candidateQuotes = quoteGroups.float.filter(quote => quote.isDex);
            } else if (isFixedRate) {
                candidateQuotes = quoteGroups.fixed;
            } else {
                candidateQuotes = quoteGroups.float.filter(quote => !quote.isDex);
            }

            bestQuote = candidateQuotes.find(quote => quote.exchange === exchange);

            if (!bestQuote) {
                bestQuote = candidateQuotes[0];
            }
        }

        if (!bestQuote) {
            if (quoteGroups.fixed.length > 0 && quoteGroups.float.length > 0) {
                const fixedQuote = quoteGroups.fixed[0];
                const floatQuote = quoteGroups.float[0];
                const fixedQuoteRate = fixedQuote?.rate ?? 0;
                const floatQuoteRate = floatQuote?.rate ?? 0;
                bestQuote = fixedQuoteRate >= floatQuoteRate ? fixedQuote : floatQuote;
            } else if (quoteGroups.fixed.length > 0) {
                bestQuote = quoteGroups.fixed[0];
            } else if (quoteGroups.float.length > 0) {
                bestQuote = quoteGroups.float[0];
            }
        }

        setQuote(bestQuote);
    }, [providers, quoteGroups, setValue, getValues]);
};

const useExchangeQuoteChangeEffect = ({ control, setValue }: ExchangeFormType) => {
    const [selectedQuote, receiveAsset] = useWatch({
        control,
        name: ['quote', 'receiveAsset'],
    });
    const symbol = getSymbolFromTradeableAsset(receiveAsset);

    const isAmountInSats = useSelector((state: WalletSettingsRootState) =>
        selectIsAmountInSats(state, symbol),
    );

    const isQuoteMatchingAsset = selectedQuote && selectedQuote.receive === receiveAsset?.cryptoId;
    const amount = selectedQuote?.receiveStringAmount;

    useEffect(() => {
        if (!isQuoteMatchingAsset || !amount) {
            setValue('receiveCryptoAmount', undefined, { shouldValidate: true });

            return;
        }

        const value =
            isAmountInSats && amount && symbol
                ? convertAmountUnitsToSubunits(amount, getNetwork(symbol).decimals)
                : amount;
        setValue('receiveCryptoAmount', value, { shouldValidate: true });
    }, [
        selectedQuote,
        isQuoteMatchingAsset,
        amount,
        receiveAsset?.cryptoId,
        isAmountInSats,
        symbol,
        setValue,
    ]);
};

const useDexQuoteApprovalInfoChangeEffect = ({
    control,
    getValues,
    setValue,
}: ExchangeFormType) => {
    const { dispatch } = useServices(injectDispatch);
    const sendAccount = useSelector(selectExchangeSelectedSendAccount);
    const receiveAddress = useSelector(selectTradingExchangeQuotesRequest)?.receiveAddress;
    const quote = useWatch({ control, name: 'quote' });

    const lastProcessedPrefetchKey = useRef<string | undefined>(undefined);
    const pendingPrefetchKeys = useRef(new Set<string>());

    // This effect is used to prefetch the approval info for the DEX quote
    // Then we can show the approval button shortly after the user selects the quote
    useEffect(() => {
        let isMounted = true;
        const { quoteId, isDex } = quote ?? {};

        if (!isDex) {
            lastProcessedPrefetchKey.current = undefined;

            return;
        }

        if (
            !quote ||
            !quoteId ||
            !sendAccount ||
            !receiveAddress ||
            !requiresTokenApproval(quote)
        ) {
            return;
        }

        const prefetchKey = `${quoteId}:${receiveAddress}`;

        if (
            pendingPrefetchKeys.current.has(prefetchKey) ||
            lastProcessedPrefetchKey.current === prefetchKey
        ) {
            return;
        }

        pendingPrefetchKeys.current.add(prefetchKey);

        void dispatch(
            exchangeThunks.prefetchDexQuoteApprovalThunk({
                account: sendAccount,
                trade: quote,
                receiveAddress,
            }),
        )
            .unwrap()
            .then(response => {
                if (isMounted && response && getValues('quote')?.quoteId === quoteId) {
                    setValue('quote', response);
                }

                lastProcessedPrefetchKey.current = prefetchKey;
            })
            .catch(() => {
                lastProcessedPrefetchKey.current = undefined;
            })
            .finally(() => {
                pendingPrefetchKeys.current.delete(prefetchKey);
            });

        return () => {
            isMounted = false;
        };
    }, [dispatch, getValues, quote, receiveAddress, sendAccount, setValue]);
};

type UseValidationsParams = {
    form: ExchangeFormType;
    limits: TradingExchangeAmountLimitProps | undefined;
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
    const quotes = useSelector(selectTradingExchangeQuotes);
    const quoteRequest = useSelector(selectTradingExchangeQuotesRequest);

    const generalAlertMsg =
        !quoteRequest || quotes.length > 0 || limits
            ? undefined
            : translate('moduleTrading.validators.noQuotes');

    useEffect(() => {
        trigger(['sendCryptoAmount']);
    }, [limits, balance, maxSpendableAmount, trigger]);

    useEffect(() => {
        setValue('generalAlert', generalAlertMsg);
    }, [generalAlertMsg, setValue]);
};

export const useExchangeForm = (): TradingFormWithMetadata<ExchangeFormType> => {
    const limits = useSelector(selectTradingExchangeAmountLimits);
    const {
        context: tradingFormContext,
        setBalance,
        setSendNetworkSymbol,
        setSendAssetSymbol,
        setContractAddress,
        setAccountKey,
    } = useContextForTradingForm(limits, { shouldReserveContractCallGas: true });
    const maxSpendableAmount = useBitcoinExchangeMaxSpendableAmount(
        tradingFormContext.maxSpendableAmount,
    );
    const context = { ...tradingFormContext, maxSpendableAmount };

    const form = useForm<ExchangeFormValues, object, ExchangeFormValidatedValues>({
        validation: exchangeFormValidationSchema,
        context,
    });
    const { control, setValue } = form;
    const { dispatch } = useServices(injectDispatch);
    const receiveAsset = useWatch({ control, name: 'receiveAsset' });

    const onSendAssetCleared = useCallback(() => {
        setExchangeSendCryptoAmount(setValue, undefined);
        dispatch(exchangeActions.sendAssetChanged());
    }, [dispatch, setValue]);

    useExchangeQuotesChangeEffect(form);
    useExchangeQuoteChangeEffect(form);
    useSendAccountChangeEffect(setValue, selectExchangeSelectedSendAccount, onSendAssetCleared);
    useReceiveAccountChangeEffect(setValue, selectExchangeSelectedReceiveAccount);
    useReceiveAccountPreselectionEffect({
        receiveAsset,
        selectSendAccount: selectExchangeSelectedSendAccount,
        selectReceiveAccount: selectExchangeSelectedReceiveAccount,
        tradingType: 'exchange',
    });
    useDexQuoteApprovalInfoChangeEffect(form);
    useSendAccountAssetBalance({
        control,
        setBalance,
        setSendNetworkSymbol,
        setSendAssetSymbol,
        setContractAddress,
        setAccountKey,
    });
    useValidations({
        form,
        limits,
        balance: context.balance,
        maxSpendableAmount: context.maxSpendableAmount,
    });
    useProviderMetadataChangeEffect(control, 'exchange');

    const { formState } = form;

    return { ...form, formState, metadata: { maxSpendableAmount: context.maxSpendableAmount } };
};
