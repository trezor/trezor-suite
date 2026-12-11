import {
    type Dispatch,
    type SetStateAction,
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';
import { type FieldPath, type UseFormReturn } from 'react-hook-form';

import { isFulfilled } from '@reduxjs/toolkit';

import { type TranslationKey, isTranslationKey, useTranslation } from '@suite/intl';
import { COMPOSE_ERROR_TYPES } from '@suite-common/wallet-constants';
import { composeSendFormTransactionFeeLevelsThunk } from '@suite-common/wallet-core';
import { type ExcludedUtxos, type FeeInfo, type FormState } from '@suite-common/wallet-types';
import { findComposeErrors, hasValidationErrors } from '@suite-common/wallet-utils';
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
import { isChanged } from '@trezor/utils';

import { type SendContextValues, type UseSendFormState } from '#src/types/wallet/sendForm';

import { useSolanaSubscribeBlocks } from './form/useSolanaSubscribeBlocks';

type Props = UseFormReturn<FormState> & {
    state: UseSendFormState;
    feeInfo: FeeInfo;
    excludedUtxos: ExcludedUtxos;
    account: UseSendFormState['account']; // account from the component props !== state.account
    updateContext: SendContextValues['updateContext'];
    setLoading: Dispatch<SetStateAction<boolean>>;
    setAmount: (index: number, amount: string) => void;
    prison?: Record<string, unknown>;
    setShowReserveBanner: SendContextValues['setShowReserveBanner'];
};

// This hook should be used only as a sub-hook of `useSendForm`
export const useSendFormCompose = ({
    getValues,
    getErrors,
    setValue,
    setError,
    formState: { isDirty },
    clearErrors,
    state,
    feeInfo,
    account,
    excludedUtxos,
    updateContext,
    setLoading,
    setAmount,
    prison,
    setShowReserveBanner,
}: Props) => {
    const [composedLevels, setComposedLevels] =
        useState<SendContextValues['composedLevels']>(undefined);
    const [composeField, setComposeField] = useState<FieldPath<FormState> | undefined>(undefined);
    const [draftSaveRequest, setDraftSaveRequest] = useState(false);

    const { dispatch } = useServices(injectDispatch);
    const { translationString } = useTranslation();

    const composeRequestID = useRef(0); // compose ID, incremented with every compose request

    const debounce = useDebounce();

    const composeDraft = useCallback(
        async (formState: FormState) => {
            // Skip composing when the live form already has validation errors (e.g. during a fee refresh).
            if (hasValidationErrors(getErrors())) return;

            // start composing without debounce
            setLoading(true);
            setComposedLevels(undefined);
            composeRequestID.current++;
            const resultID = composeRequestID.current;

            const result = await dispatch(
                composeSendFormTransactionFeeLevelsThunk({
                    formState,
                    composeContext: {
                        account,
                        network: state.network,
                        feeInfo,
                        excludedUtxos,
                        prison,
                    },
                }),
            );

            if (resultID === composeRequestID.current) {
                if (isFulfilled(result) && !hasValidationErrors(getErrors())) {
                    setComposedLevels(result.payload);
                } else {
                    // undefined result will not be processed by useEffect below, reset loader
                    setLoading(false);
                }
            }
        },
        [account, dispatch, getErrors, prison, excludedUtxos, setLoading, state.network, feeInfo],
    );

    // Create a compose request
    const composeRequest = useCallback(
        async (field: FieldPath<FormState> | undefined = 'outputs.0.amount') => {
            // reset current precomposed transactions
            setComposedLevels(undefined);
            // update request id
            composeRequestID.current++;
            // clear errors from previous compose process
            const composeErrors = findComposeErrors(getErrors());
            if (composeErrors.length > 0) {
                clearErrors(composeErrors);
            }
            // set state value for later use in updateComposedValues function
            setComposeField(field);
            // start composing
            setLoading(true);

            // store current request ID before async debounced process and compare it later. see explanation below
            const resultID = composeRequestID.current;
            const result = await debounce(() => {
                // Validation errors can change while this request is debounced.
                if (Object.keys(getErrors()).length > 0) {
                    return Promise.resolve(undefined);
                }

                const formState = getValues();
                // save draft (it could be changed later, after composing)
                setDraftSaveRequest(true);

                return dispatch(
                    composeSendFormTransactionFeeLevelsThunk({
                        formState,
                        composeContext: {
                            account,
                            network: state.network,
                            feeInfo,
                            excludedUtxos,
                            prison,
                        },
                    }),
                );
            });

            // RACE-CONDITION NOTE:
            // resultID could be outdated when composeRequestID was updated by another upcoming/pending composeRequest and render tick didn't process it yet,
            // therefore another debounce process was not called yet to interrupt current one
            // unexpected result: `updateComposedValues` is trying to work with updated/newer FormState
            if (resultID === composeRequestID.current) {
                if (isFulfilled(result)) {
                    // set new composed transactions
                    setComposedLevels(result.payload);
                } else {
                    // result undefined: (FormState got errors or sendFormActions got errors)
                    // undefined result will not be processed by useEffect below, reset loader
                    setLoading(false);
                }
            }
        },
        [
            debounce,
            dispatch,
            setLoading,
            getErrors,
            clearErrors,
            getValues,
            account,
            state.network,
            feeInfo,
            excludedUtxos,
            prison,
        ],
    );

    // update fields AFTER composedLevels change or selectedFee change (below)
    const updateComposedValues = useCallback(
        (composed: PrecomposedTransaction | PrecomposedTransactionCardano) => {
            const values = getValues();
            if (!composed) return;
            if (composed.type === 'error') {
                const { error, errorMessage } = composed;
                if (!errorMessage || !isTranslationKey(errorMessage.id)) {
                    // composed tx doesn't have an errorMessage (Translation props)
                    // this error is unexpected and should be handled in sendFormActions
                    console.warn('Compose unexpected error', error);
                    setLoading(false);

                    return;
                }

                const getErrorType = (translationKey: TranslationKey) => {
                    switch (translationKey) {
                        case 'TR_NOT_ENOUGH_ANONYMIZED_FUNDS_WARNING':
                            return COMPOSE_ERROR_TYPES.ANONYMITY;
                        case 'TR_NOT_ENOUGH_SELECTED':
                            return COMPOSE_ERROR_TYPES.COIN_CONTROL;
                        default:
                            return COMPOSE_ERROR_TYPES.COMPOSE;
                    }
                };

                const formError = {
                    type: getErrorType(errorMessage.id),
                    message: translationString(errorMessage.id, errorMessage.values),
                };

                if (composeField) {
                    // setError to the field which created `composeRequest`
                    setError(composeField, formError);
                } else if (values.outputs) {
                    // setError to the all `Amount` fields, composeField not specified (load draft case)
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

            const { setMaxOutputId } = values;
            // set calculated and formatted "max" value to `Amount` input
            if (typeof setMaxOutputId === 'number' && composed.max) {
                setAmount(setMaxOutputId, composed.max);
                setShowReserveBanner(true);
                setDraftSaveRequest(true);
            } else {
                setShowReserveBanner(false);
            }
            setLoading(false);
        },
        [
            composeField,
            getValues,
            setAmount,
            getErrors,
            setError,
            clearErrors,
            setValue,
            setLoading,
            translationString,
            setShowReserveBanner,
        ],
    );

    // handle composedLevels change, setValues or errors for composeField
    useEffect(() => {
        // do nothing if there are no composedLevels
        if (!composedLevels) return;

        const values = getValues();
        const { selectedFee, setMaxOutputId } = values;
        let composed = composedLevels[selectedFee || 'normal'];

        // composed transaction does not exists (not going to happen?)
        if (!composed) return;

        // selectedFee was not set yet (no interaction with Fees) and default (normal) fee tx is not valid
        // OR setMax option was used
        // try to switch to nearest possible composed transaction
        const shouldSwitch =
            !selectedFee || (typeof setMaxOutputId === 'number' && selectedFee !== 'custom');
        if (shouldSwitch && composed.type === 'error') {
            // find nearest possible tx
            // eslint-disable-next-line no-restricted-syntax -- composedLevels is keyed by fee labels but typed as Record<string, …>, so assert the keys back to FeeLevel['label']
            const nearest = (Object.keys(composedLevels) as FeeLevel['label'][]).find(
                key => composedLevels[key]?.type !== 'error',
            );
            // switch to it
            const nearestComposed = nearest ? composedLevels[nearest] : undefined;
            if (nearest && nearestComposed) {
                composed = nearestComposed;
                setValue('selectedFee', nearest);
                if (nearest === 'custom') {
                    // @ts-expect-error: type = error already filtered above
                    const { feePerByte, feeLimit, maxPriorityFeePerGas, maxFeePerGas } = composed;
                    setValue('feePerUnit', feePerByte);
                    setValue('feeLimit', feeLimit || '');
                    setValue('maxPriorityFeePerGas', maxPriorityFeePerGas);
                    setValue('maxFeePerGas', maxFeePerGas);
                }
                setDraftSaveRequest(true);
            }
            // or do nothing, use default composed tx
        }

        updateComposedValues(composed);
    }, [composedLevels, getValues, setValue, updateComposedValues]);

    // called from the useFees sub-hook
    const onFeeLevelChange = useCallback(
        (prev: FormState['selectedFee'], current: FormState['selectedFee']) => {
            if (!composedLevels) return;
            if (current === 'custom') {
                // set custom level from previously selected level
                const prevLevel = composedLevels[prev || 'normal'] ?? composedLevels.normal;
                const level = {
                    ...composedLevels,
                    custom: prevLevel,
                } as
                    | (PrecomposedLevels & {
                          custom: PrecomposedTransaction;
                      })
                    | (PrecomposedLevelsCardano & {
                          custom: PrecomposedTransactionCardano;
                      });
                setComposedLevels(level);
            } else {
                const currentLevel = composedLevels[current || 'normal'];
                if (currentLevel) {
                    updateComposedValues(currentLevel);
                }
            }
            setDraftSaveRequest(true);
        },
        [composedLevels, updateComposedValues],
    );

    // handle props.account change:
    // - update context state (state.account)
    // - compose transaction with new data
    useEffect(() => {
        if (
            !isChanged(
                { account: state.account },
                { account },
                { account: ['availableBalance', 'addresses', 'balance', 'misc', 'utxo'] }, // only check relevant properties, otherwise it might recompose the transaction unnecessarily
            )
        ) {
            return; // account didn't change
        }
        if (!isDirty) {
            // there was no interaction with the form, just update state.account
            updateContext({ account });

            return;
        }

        // reset precomposed transactions
        setComposedLevels(undefined);
        // set ref for later use in processComposeRequest function
        composeRequestID.current++;
        // clear errors from compose process
        const composeErrors = findComposeErrors(getErrors());
        if (composeErrors.length > 0) {
            clearErrors(composeErrors);
        }
        // start composing
        setLoading(true);
        updateContext({ account });
    }, [
        state.account,
        feeInfo.dustLimit,
        isDirty,
        account,
        clearErrors,
        getErrors,
        updateContext,
        setLoading,
    ]);

    // Subscribe to blocks for Solana, since they are not fetched globally
    useSolanaSubscribeBlocks(state.account);

    return {
        composeDraft,
        composeRequest,
        draftSaveRequest,
        setDraftSaveRequest,
        composedLevels,
        setComposedLevels,
        onFeeLevelChange,
    };
};
