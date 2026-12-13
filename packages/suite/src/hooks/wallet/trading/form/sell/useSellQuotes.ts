import { useEffect, useRef } from 'react';
import { type UseFormReturn, useWatch } from 'react-hook-form';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import {
    TRADING_FORM_AMOUNT_INPUT_SOURCE,
    TRADING_FORM_AMOUNT_IN_CRYPTO,
    TRADING_FORM_COUNTRY_SELECT,
    TRADING_FORM_COUNTRY_SUBDIVISION_SELECT,
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_OUTPUT_CURRENCY,
    TRADING_FORM_OUTPUT_FIAT,
    TRADING_FORM_PAYMENT_METHOD_SELECT,
    TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
    type TradingSellFormProps,
    selectTradingSelectedPaymentMethodByType,
    sellThunks,
    tradingActions,
    tradingSellActions,
} from '@suite-common/trading';
import { type Network } from '@suite-common/wallet-config';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

import {
    getSellActiveAmount,
    getSellActiveAmountField,
    isSellQuotesFetchAllowed,
} from '#src/utils/wallet/trading/sellQuotesRequestUtils';

import { useTradingQuoteRequest } from '../common/useTradingQuoteRequest';

type UseSellQuotesProps = {
    methods: UseFormReturn<TradingSellFormProps>;
    network: Network | undefined;
    shouldSendInSats: boolean | undefined;
    composeRequestCallback: () => void;
};

const SELL_IMMEDIATE_FIELDS = [
    TRADING_FORM_COUNTRY_SELECT,
    TRADING_FORM_COUNTRY_SUBDIVISION_SELECT,
    TRADING_FORM_OUTPUT_CURRENCY,
] as const;

const SELL_DEBOUNCED_FIELDS = [
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_OUTPUT_FIAT,
    TRADING_FORM_AMOUNT_IN_CRYPTO,
] as const;

export const useSellQuotes = ({
    methods,
    network,
    shouldSendInSats,
    composeRequestCallback,
}: UseSellQuotesProps) => {
    const { analytics, dispatch, getState } = useServices(
        injectDesktopAnalytics,
        injectDispatch,
        injectGetState,
    );

    const sendCryptoSelect = useWatch({
        control: methods.control,
        name: TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
    });

    const { isScheduledQuotesRefresh, refreshQuotes } = useTradingQuoteRequest({
        methods,
        immediateFields: SELL_IMMEDIATE_FIELDS,
        debouncedFields: SELL_DEBOUNCED_FIELDS,
        getActiveAmountField: getSellActiveAmountField,
        getActiveAmount: getSellActiveAmount,
        isFetchAllowed: isSellQuotesFetchAllowed,
        requestQuotes: values =>
            network
                ? dispatch(
                      sellThunks.handleRequestThunk({
                          formValues: values,
                          network,
                          shouldSendInSats,
                          composeRequestCallback,
                      }),
                  )
                : null,
        stopScheduler: () => dispatch(tradingActions.stopRefetchQuotes()),
        onResolved: (quotes, values) => {
            analytics.report({
                type: events.tradeReceivedQuotesEvent.name,
                payload: {
                    type: 'sell',
                    count: quotes.length,
                    input: values[TRADING_FORM_AMOUNT_INPUT_SOURCE],
                },
            });

            const selectedPaymentMethod = values.paymentMethod?.value;
            const paymentMethodOption = selectTradingSelectedPaymentMethodByType(
                getState(),
                'sell',
                selectedPaymentMethod,
            );

            if (paymentMethodOption && paymentMethodOption.value !== selectedPaymentMethod) {
                methods.setValue(TRADING_FORM_PAYMENT_METHOD_SELECT, paymentMethodOption);
            }
        },
        isRequestContextAvailable: !!network,
    });

    const sendCryptoKey = `${sendCryptoSelect?.accountKey ?? ''}:${sendCryptoSelect?.id ?? ''}`;
    const previousSendCryptoKeyRef = useRef(sendCryptoKey);
    useEffect(() => {
        if (sendCryptoKey === previousSendCryptoKeyRef.current) {
            return;
        }
        previousSendCryptoKeyRef.current = sendCryptoKey;
        refreshQuotes();
    }, [sendCryptoKey, refreshQuotes]);

    useEffect(() => {
        if (!network) {
            dispatch(tradingSellActions.clearQuotes());
        }
    }, [network, dispatch]);

    return { isScheduledQuotesRefresh };
};
