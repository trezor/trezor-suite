import { useEffect, useRef } from 'react';
import { type UseFormReturn, useWatch } from 'react-hook-form';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { injectAddressValidator } from '@suite-common/networks';
import {
    TRADING_EXCHANGE_FORM,
    TRADING_EXCHANGE_FORM_CEX,
    TRADING_EXCHANGE_FORM_DEX,
    TRADING_FORM_AMOUNT_INPUT_SOURCE,
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_PROVIDER_SELECT,
    TRADING_FORM_RECEIVE_CRYPTO_CURRENCY_SELECT,
    TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
    type TradingExchangeFormProps,
    exchangeThunks,
    isReceiveAddressCoherent,
    selectTradingExchangeCexQuotes,
    selectTradingExchangeDexQuotes,
    selectTradingExchangeQuotes,
    tradingActions,
    tradingExchangeActions,
} from '@suite-common/trading';
import { type Network } from '@suite-common/wallet-config';
import { type AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import {
    getExchangeActiveAmount,
    getExchangeActiveAmountField,
    isExchangeQuotesFetchAllowed,
} from '#src/utils/wallet/trading/exchangeQuotesRequestUtils';

import { useTradingQuoteRequest } from '../common/useTradingQuoteRequest';

type UseExchangeQuotesProps = {
    methods: UseFormReturn<TradingExchangeFormProps>;
    network: Network | undefined;
    shouldSendInSats: boolean | undefined;
    fromAddress?: string;
    receiveAddress?: string;
    receiveAccountKey?: AccountKey;
    receiveAccountSymbol?: NetworkSymbol;
    composeRequestCallback: () => void;
    isDexOnly?: boolean;
};

const EXCHANGE_IMMEDIATE_FIELDS = [] as const;

const EXCHANGE_DEBOUNCED_FIELDS = [TRADING_FORM_OUTPUT_AMOUNT] as const;

export const useExchangeQuotes = ({
    methods,
    network,
    shouldSendInSats,
    fromAddress,
    receiveAddress,
    receiveAccountKey,
    receiveAccountSymbol,
    composeRequestCallback,
    isDexOnly,
}: UseExchangeQuotesProps) => {
    const { addressValidator, analytics, dispatch } = useServices(
        injectAddressValidator,
        injectDesktopAnalytics,
        injectDispatch,
    );

    const dexQuotes = useSelector(selectTradingExchangeDexQuotes);
    const cexQuotes = useSelector(selectTradingExchangeCexQuotes);
    const quotes = useSelector(selectTradingExchangeQuotes);

    // Subscribe to receiveCryptoSelect so the receiveIdentityKey effect fires on receive-asset changes.
    const receiveCryptoSelect = useWatch({
        control: methods.control,
        name: TRADING_FORM_RECEIVE_CRYPTO_CURRENCY_SELECT,
    });

    const sendCryptoSelect = useWatch({
        control: methods.control,
        name: TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
    });

    const receiveIdentityKey = JSON.stringify({
        receiveCryptoId: receiveCryptoSelect?.id,
        receiveAddress,
        receiveAccountKey,
    });

    const { isScheduledQuotesRefresh, refreshQuotes, abortActiveRequest } = useTradingQuoteRequest({
        methods,
        immediateFields: EXCHANGE_IMMEDIATE_FIELDS,
        debouncedFields: EXCHANGE_DEBOUNCED_FIELDS,
        getActiveAmountField: getExchangeActiveAmountField,
        getActiveAmount: getExchangeActiveAmount,
        isFetchAllowed: values => !!network && isExchangeQuotesFetchAllowed(values),
        requestQuotes: values =>
            dispatch(
                exchangeThunks.handleRequestThunk({
                    formValues: {
                        ...values,
                        fromAddress: fromAddress ?? values.fromAddress,
                        receiveAddress,
                        receiveAccountKey,
                    },
                    network: network!,
                    shouldSendInSats,
                    composeRequestCallback,
                    isDexOnly,
                }),
            ),
        stopScheduler: () => dispatch(tradingActions.stopRefetchQuotes()),
        onResolved: (quotes, values) => {
            analytics.report({
                type: events.tradeReceivedQuotesEvent.name,
                payload: {
                    type: 'exchange',
                    count: quotes.length,
                    input: values[TRADING_FORM_AMOUNT_INPUT_SOURCE],
                },
            });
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

    const previousReceiveIdentityKey = useRef(receiveIdentityKey);
    useEffect(() => {
        if (receiveIdentityKey === previousReceiveIdentityKey.current) {
            return;
        }
        previousReceiveIdentityKey.current = receiveIdentityKey;
        dispatch(tradingExchangeActions.saveSelectedQuote(undefined));

        if (
            !isReceiveAddressCoherent({
                addressValidator,
                receiveAddress,
                receiveCryptoId: receiveCryptoSelect?.id,
                receiveAccountKey,
                receiveAccountSymbol,
            })
        ) {
            abortActiveRequest();

            return;
        }

        refreshQuotes();
    }, [
        receiveIdentityKey,
        receiveAddress,
        receiveCryptoSelect?.id,
        receiveAccountKey,
        receiveAccountSymbol,
        addressValidator,
        dispatch,
        refreshQuotes,
        abortActiveRequest,
    ]);

    const exchangeType = useWatch({ control: methods.control, name: TRADING_EXCHANGE_FORM });
    const provider = useWatch({ control: methods.control, name: TRADING_FORM_PROVIDER_SELECT });

    useEffect(() => {
        const [bestQuote] = quotes;

        if (bestQuote && !provider) {
            const bestQuoteExchangeType = bestQuote.isDex
                ? TRADING_EXCHANGE_FORM_DEX
                : TRADING_EXCHANGE_FORM_CEX;

            if (exchangeType !== bestQuoteExchangeType) {
                methods.setValue(TRADING_EXCHANGE_FORM, bestQuoteExchangeType);
            }

            return;
        }

        const isSelectedDexButFoundOnlyCex =
            exchangeType === TRADING_EXCHANGE_FORM_DEX && !dexQuotes.length && cexQuotes.length;
        const isSelectedCexButFoundOnlyDex =
            exchangeType === TRADING_EXCHANGE_FORM_CEX && dexQuotes.length && !cexQuotes.length;
        const isSelectedDexButNotFoundAny =
            !isDexOnly &&
            exchangeType === TRADING_EXCHANGE_FORM_DEX &&
            !dexQuotes.length &&
            !cexQuotes.length;

        if (isSelectedDexButFoundOnlyCex) {
            methods.setValue(TRADING_EXCHANGE_FORM, TRADING_EXCHANGE_FORM_CEX);
        } else if (isSelectedCexButFoundOnlyDex) {
            methods.setValue(TRADING_EXCHANGE_FORM, TRADING_EXCHANGE_FORM_DEX);
        } else if (isSelectedDexButNotFoundAny) {
            methods.setValue(TRADING_EXCHANGE_FORM, TRADING_EXCHANGE_FORM_CEX);
        }
    }, [quotes, dexQuotes, cexQuotes, exchangeType, provider, methods, isDexOnly]);

    return {
        cexQuotes,
        dexQuotes,
        isScheduledQuotesRefresh,
        refreshQuotes,
    };
};
