import { useCallback, useEffect, useRef, useState } from 'react';
import { type FieldPath, type UseFormReturn } from 'react-hook-form';

import { isFulfilled } from '@reduxjs/toolkit';

import { isTranslationKey, useTranslation } from '@suite/intl';
import { COMPOSE_ERROR_TYPES } from '@suite-common/wallet-constants';
import { composeSendFormTransactionFeeLevelsThunk } from '@suite-common/wallet-core';
import { type ComposeActionContext, type FormState } from '@suite-common/wallet-types';
import { findComposeErrors } from '@suite-common/wallet-utils';
import { type FeeLevel } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import {
    type PrecomposedLevels,
    type PrecomposedLevelsCardano,
    type PrecomposedTransaction,
    type PrecomposedTransactionCardano,
} from '@trezor/network-module-suite-common-types';
import { useDebounce } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { signAndPushSendFormTransactionThunk } from '#src/actions/wallet/send/sendFormThunks';
import { type SendContextValues } from '#src/types/wallet/sendForm';

const DEFAULT_FIELD = 'outputs.0.amount';
const COMPOSE_FAILED = 'compose-failed';

interface Props<TFieldValues extends FormState> extends UseFormReturn<TFieldValues> {
    state: ComposeActionContext | undefined;
    defaultField?: FieldPath<TFieldValues>;
}

// shareable sub-hook used in useRbfForm and useSendForm (TODO)

export const useCompose = <TFieldValues extends FormState>({
    state,
    defaultField,
    getValues,
    getErrors,
    clearErrors,
    ...props
}: Props<TFieldValues>) => {
    const [isLoading, setLoading] = useState(false);
    const [hasComposeFailed, setHasComposeFailed] = useState(false);
    const composeRequestIDRef = useRef(0);
    const prevFeeInfoRef = useRef(state?.feeInfo);
    const defaultFieldRef = useRef(defaultField || DEFAULT_FIELD);
    const [composedLevels, setComposedLevels] =
        useState<SendContextValues['composedLevels']>(undefined);
    const [composeField, setComposeField] = useState<string | undefined>(undefined);
    const { translationString } = useTranslation();

    const { dispatch } = useServices(injectDispatch);

    // actions
    const debounce = useDebounce();

    // Type assertion allowing to make the hook reusable, see https://stackoverflow.com/a/73624072
    // This allows the hook to set values and errors for fields shared among multiple forms without passing them as arguments.
    const { setError, setValue } = props as unknown as UseFormReturn<FormState>;

    // update composeRequestID
    const composeRequest = useCallback(
        async (field = defaultFieldRef.current) => {
            // skip compose for cached older fee (edge case for trading)
            if (!state || (prevFeeInfoRef.current?.blockHeight ?? 0) > state.feeInfo.blockHeight) {
                return;
            }

            // reset precomposed transactions
            setComposedLevels(undefined);
            // set ref for later use in useEffect
            composeRequestIDRef.current += 1;
            // set field value for later use in updateComposedValues
            setComposeField(field);
            // start composing
            setLoading(true);

            // store current request ID before async debounced process and compare it later. see explanation below
            const resultID = composeRequestIDRef.current;
            const result = await debounce(() => {
                const errors = getErrors();
                const errorCount = Object.values(errors).reduce(
                    (count, error) =>
                        count +
                        (Array.isArray(error)
                            ? error.reduce(
                                  (sum, output) => sum + Object.keys(output ?? {}).length,
                                  0,
                              )
                            : 1),
                    0,
                );
                if (errorCount > findComposeErrors(errors).length) {
                    return Promise.resolve(undefined);
                }

                const formState = getValues();

                return dispatch(
                    composeSendFormTransactionFeeLevelsThunk({
                        formState,
                        composeContext: state,
                    }),
                ).then(res => (isFulfilled(res) ? res.payload : COMPOSE_FAILED));
            });

            // RACE-CONDITION NOTE:
            // resultID could be outdated when composeRequestID was updated by another upcoming/pending composeRequest and render tick didn't process it yet,
            // therefore another debounce process was not called yet to interrupt current one
            // unexpected result: `updateComposedValues` is trying to work with updated/newer FormState
            if (resultID === composeRequestIDRef.current) {
                setHasComposeFailed(result === COMPOSE_FAILED);

                if (result && result !== COMPOSE_FAILED) {
                    // set new composed transactions
                    setComposedLevels(result);
                } else {
                    // result undefined: (FormState got errors or sendFormActions got errors)
                    // undefined result will not be processed by useEffect below, reset loader
                    setLoading(false);
                }
            }
        },
        [state, getErrors, debounce, getValues, dispatch],
    );

    // update fields AFTER composedLevels change or selectedFee change (below)
    const updateComposedValues = useCallback(
        (composed: PrecomposedTransaction | PrecomposedTransactionCardano) => {
            if (!composed) return;

            const values = getValues();
            if (composed.type === 'error') {
                const { error, errorMessage } = composed;
                if (!errorMessage || !isTranslationKey(errorMessage.id)) {
                    // composed tx doesn't have an errorMessage (Translation props)
                    // this error is unexpected and should be handled in sendFormActions
                    console.warn('Compose unexpected error', error);
                    setLoading(false);

                    return;
                }

                const formError = {
                    type: COMPOSE_ERROR_TYPES.COMPOSE,
                    message: translationString(errorMessage.id, errorMessage.values),
                };

                if (composeField) {
                    // setError to the field which created `composeRequest`
                    setError(composeField as FieldPath<FormState>, formError);
                } else if (defaultFieldRef.current !== DEFAULT_FIELD) {
                    // if defaultField in not an amount (like rbf case, defaultField: selectedFee)
                    // setError to this particular field
                    setError(defaultFieldRef.current as FieldPath<FormState>, formError);
                } else if (values.outputs) {
                    // setError to the all `Amount` fields, composeField is not specified (load draft case)
                    values.outputs.forEach((_, i) => setError(`outputs.${i}.amount`, formError));
                }
                setLoading(false);

                return;
            }

            const composeErrors = findComposeErrors(getErrors());
            if (composeErrors.length > 0) {
                clearErrors(composeErrors);
            }

            // update feeLimit field if present (calculated from ethereum data size)
            setValue('estimatedFeeLimit', composed.estimatedFeeLimit);
            setLoading(false);
        },
        [composeField, getValues, setValue, getErrors, setError, clearErrors, translationString],
    );

    // called from the useFees sub-hook
    const onFeeLevelChange = useCallback(
        (prev: FormState['selectedFee'], current: FormState['selectedFee']) => {
            if (!composedLevels) return;
            if (current === 'custom') {
                // set custom level from previously selected level
                const prevLevel = composedLevels[prev || 'normal'];
                const levels = {
                    ...composedLevels,
                    custom: prevLevel,
                } as
                    | (PrecomposedLevels & {
                          custom: PrecomposedTransaction;
                      })
                    | (PrecomposedLevelsCardano & {
                          custom: PrecomposedTransactionCardano;
                      });
                setComposedLevels(levels);
            } else {
                const currentLevel = composedLevels[current || 'normal'];
                if (currentLevel) {
                    updateComposedValues(currentLevel);
                }
            }
        },
        [composedLevels, updateComposedValues],
    );

    const switchToNearestFee = useCallback(
        (composedLevels: PrecomposedLevels | PrecomposedLevelsCardano) => {
            const { selectedFee, setMaxOutputId } = getValues();
            let composed = composedLevels[selectedFee || 'normal'];

            // composed transaction does not exists (should never happen)
            if (!composed) return;

            // selectedFee was not set yet (no interaction with Fees) and default (normal) fee tx is not valid
            // OR setMax option was used
            // try to switch to nearest possible composed transaction
            const shouldSwitch =
                !selectedFee || (typeof setMaxOutputId === 'number' && selectedFee !== 'custom');
            if (shouldSwitch && composed.type === 'error') {
                // find nearest possible tx
                const nearest = Object.keys(composedLevels)
                    .reverse()
                    .find((key): key is FeeLevel['label'] => composedLevels[key]?.type !== 'error');
                // switch to it
                const nearestComposed = nearest ? composedLevels[nearest] : undefined;
                if (nearest && nearestComposed) {
                    composed = nearestComposed;
                    setValue('selectedFee', nearest);
                    if (nearest === 'custom') {
                        // @ts-expect-error: type = error already filtered above
                        const { feePerByte, feeLimit, maxFeePerGas, maxPriorityFeePerGas } =
                            composed;
                        setValue('feePerUnit', feePerByte);
                        setValue('feeLimit', feeLimit || '');
                        setValue('maxFeePerGas', maxFeePerGas);
                        setValue('maxPriorityFeePerGas', maxPriorityFeePerGas);
                    }
                }
                // or do nothing, use default composed tx
            }

            if (composed) {
                updateComposedValues(composed);
            }
        },
        [getValues, setValue, updateComposedValues],
    );

    // trigger initial compose process
    useEffect(() => {
        if (state && composeRequestIDRef.current === 0) {
            composeRequest();
        }
    }, [state, composeRequest]);

    useEffect(() => {
        const hasFeeInfoChanged =
            state && state?.feeInfo.blockHeight !== prevFeeInfoRef.current?.blockHeight;

        if (hasFeeInfoChanged) {
            prevFeeInfoRef.current = state.feeInfo;
            composeRequest();
        }
    }, [state, state?.feeInfo, composeRequest]);

    // handle composedLevels change
    useEffect(() => {
        // do nothing if there are no composedLevels
        if (!composedLevels) return;
        switchToNearestFee(composedLevels);
    }, [composedLevels, switchToNearestFee]);

    // called from the UI, triggers signing process
    const sign = async () => {
        if (!state) return;

        const formState = getValues();
        const precomposedTransaction = composedLevels
            ? composedLevels[formState.selectedFee || 'normal']
            : undefined;
        if (precomposedTransaction?.type === 'final') {
            // sign workflow in Actions:
            // signSendFormTransactionThunk > sign[COIN]TransactionThunk > sendFormActions.storeSignedTransaction (modal with promise decision)
            const result = await dispatch(
                signAndPushSendFormTransactionThunk({
                    formState,
                    precomposedTransaction,
                    selectedAccount: state.account,
                }),
            ).unwrap();

            return result?.success;
        }
    };

    return {
        isLoading,
        hasComposeFailed,
        composeRequest,
        composedLevels,
        onFeeLevelChange,
        setComposedLevels,
        signTransaction: sign,
    };
};
