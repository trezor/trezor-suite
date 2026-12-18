import { useCallback, useEffect, useRef, useState } from 'react';
import { type FieldPath, type FieldValues, type UseFormReturn } from 'react-hook-form';

import { useTradingRefetchScheduler } from '@suite-common/trading';
import { useCurrentRef } from '@trezor/react-utils';

import { isTradingAmountLimitError } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputFiatCrypto/tradingFormInputFiatCryptoRules';

export const DEBOUNCE_DELAY_MS = 500;

type AbortableRequest<TResult> = {
    abort: () => void;
    unwrap: () => Promise<TResult>;
};

type UseTradingQuoteRequestProps<TFormProps extends FieldValues, TResult> = {
    methods: UseFormReturn<TFormProps>;
    immediateFields: readonly FieldPath<TFormProps>[];
    debouncedFields: readonly FieldPath<TFormProps>[];
    getActiveAmountField: (values: TFormProps) => FieldPath<TFormProps>;
    getActiveAmount: (values: TFormProps) => string | undefined;
    isFetchAllowed: (values: TFormProps) => boolean;
    requestQuotes: (values: TFormProps) => AbortableRequest<TResult> | null;
    stopScheduler: () => void;
    onResolved?: (result: TResult, values: TFormProps) => void;
    isRequestContextAvailable?: boolean;
};

export const useTradingQuoteRequest = <TFormProps extends FieldValues, TResult>({
    methods,
    isRequestContextAvailable = true,
    ...config
}: UseTradingQuoteRequestProps<TFormProps, TResult>) => {
    const controllerRef = useRef<AbortController | null>(null);
    const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isQuoteLifecycleActive = useRef(false);
    const lastActiveAmountKeyRef = useRef<string | undefined>(undefined);

    const [isScheduledQuotesRefresh, setIsScheduledQuotesRefresh] = useState(false);

    const configRef = useCurrentRef(config);

    const getActiveAmountKey = useCallback(
        (values: TFormProps) => {
            const { getActiveAmountField, getActiveAmount } = configRef.current;

            return `${getActiveAmountField(values)}=${getActiveAmount(values) ?? ''}`;
        },
        [configRef],
    );

    const abortActiveRequest = useCallback(() => {
        controllerRef.current?.abort();
        controllerRef.current = null;
        setIsScheduledQuotesRefresh(false);
    }, []);

    const clearDebounceTimer = useCallback(() => {
        if (debounceTimer.current !== null) {
            clearTimeout(debounceTimer.current);
            debounceTimer.current = null;
        }
    }, []);

    const stopQuoteRequests = useCallback(() => {
        abortActiveRequest();
        clearDebounceTimer();
        setIsScheduledQuotesRefresh(false);

        if (!isQuoteLifecycleActive.current) {
            return;
        }

        isQuoteLifecycleActive.current = false;
        configRef.current.stopScheduler();
    }, [abortActiveRequest, clearDebounceTimer, configRef]);

    const refreshQuotes = useCallback(async () => {
        const values = methods.getValues();
        lastActiveAmountKeyRef.current = getActiveAmountKey(values);

        if (!configRef.current.isFetchAllowed(values)) {
            stopQuoteRequests();

            return;
        }

        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;
        const { signal } = controller;

        const activeAmountField = configRef.current.getActiveAmountField(values);
        const isValid = await methods.trigger(activeAmountField);

        if (signal.aborted) {
            return;
        }

        const isAmountLimitError = isTradingAmountLimitError(
            methods.getFieldState(activeAmountField).error?.type,
        );

        if (!isValid && !isAmountLimitError) {
            stopQuoteRequests();

            return;
        }

        const currentValues = methods.getValues();

        const request = configRef.current.requestQuotes(currentValues);

        if (!request) {
            stopQuoteRequests();

            return;
        }

        setIsScheduledQuotesRefresh(true);

        signal.addEventListener('abort', () => request.abort(), { once: true });
        isQuoteLifecycleActive.current = true;

        try {
            const result = await request.unwrap();

            if (signal.aborted) {
                return;
            }

            configRef.current.onResolved?.(result, currentValues);
            setIsScheduledQuotesRefresh(false);
        } catch {
            if (!signal.aborted) {
                setIsScheduledQuotesRefresh(false);
            }
        }
    }, [methods, configRef, getActiveAmountKey, stopQuoteRequests]);

    useTradingRefetchScheduler({
        onRefetch: () => {
            if (configRef.current.isFetchAllowed(methods.getValues())) {
                refreshQuotes();
            }
        },
    });

    useEffect(() => {
        const subscription = methods.watch((_, { name }) => {
            if (!name) {
                lastActiveAmountKeyRef.current = undefined;

                return;
            }

            const { immediateFields, debouncedFields, isFetchAllowed } = configRef.current;
            const isImmediate = immediateFields.includes(name);

            if (!isImmediate && !debouncedFields.includes(name)) {
                return;
            }

            const values = methods.getValues();
            const activeAmountKey = getActiveAmountKey(values);

            if (!isImmediate && activeAmountKey === lastActiveAmountKeyRef.current) {
                return;
            }

            lastActiveAmountKeyRef.current = activeAmountKey;
            abortActiveRequest();

            if (!isFetchAllowed(values)) {
                stopQuoteRequests();

                return;
            }

            setIsScheduledQuotesRefresh(true);
            clearDebounceTimer();

            if (isImmediate) {
                refreshQuotes();
            } else {
                debounceTimer.current = setTimeout(() => {
                    refreshQuotes();
                }, DEBOUNCE_DELAY_MS);
            }
        });

        return () => subscription.unsubscribe();
    }, [
        methods,
        configRef,
        getActiveAmountKey,
        abortActiveRequest,
        clearDebounceTimer,
        stopQuoteRequests,
        refreshQuotes,
    ]);

    // Runs on mount too — a form mounted already valid (e.g. buy redirect) fetches immediately.
    useEffect(() => {
        if (isRequestContextAvailable) {
            refreshQuotes();
        } else {
            stopQuoteRequests();
        }
    }, [isRequestContextAvailable, stopQuoteRequests, refreshQuotes]);

    useEffect(
        () => () => {
            stopQuoteRequests();
        },
        [stopQuoteRequests],
    );

    return {
        isScheduledQuotesRefresh,
        refreshQuotes,
        abortActiveRequest,
    };
};
