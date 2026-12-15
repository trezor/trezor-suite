import { useEffect, useRef } from 'react';
import { type FieldPath, type UseFormReturn } from 'react-hook-form';

import { type FeeInfo, type FormState } from '@suite-common/wallet-types';
import { type FeeLevel } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { isEip1559 } from '@trezor/network-ethereum-suite-common';
import {
    type PrecomposedLevels,
    type PrecomposedLevelsCardano,
} from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';

export type FeesFormValues = Pick<
    FormState,
    | 'feeLimit'
    | 'estimatedFeeLimit'
    | 'outputs'
    | 'selectedFee'
    | 'estimatedFeeLimit'
    | 'feePerUnit'
    | 'maxPriorityFeePerGas'
    | 'maxFeePerGas'
>;

interface Props<TFieldValues extends FeesFormValues> extends UseFormReturn<TFieldValues> {
    defaultValue?: FeeLevel['label'];
    feeInfo?: FeeInfo;
    onChange?: (prev?: FeeLevel['label'], current?: FeeLevel['label']) => void;
    composeRequest?: (field?: FieldPath<FormState>) => void;
    composedLevels?: PrecomposedLevels | PrecomposedLevelsCardano;
}

// shareable sub-hook used in useRbfForm and useSendForm (TODO)

export const useFees = <TFieldValues extends FeesFormValues>({
    defaultValue,
    feeInfo,
    onChange,
    composeRequest,
    composedLevels,
    formState: { errors },
    ...props
}: Props<TFieldValues>) => {
    const { dispatch } = useServices(injectDispatch);

    // local references
    const selectedFeeRef = useRef(defaultValue);
    const feePerUnitRef = useRef<string | undefined>('');
    const feeLimitRef = useRef<string | undefined>('');
    const maxPriorityFeePerGasRef = useRef<string | undefined>('');
    const maxFeePerGasRef = useRef<string | undefined>('');

    // Type assertion allowing to make the component reusable, see https://stackoverflow.com/a/73624072.
    const { clearErrors, getValues, register, setValue, watch } =
        props as unknown as UseFormReturn<FormState>;

    // register custom form fields (without HTMLElement)
    useEffect(() => {
        register('selectedFee', { shouldUnregister: true });
        register('estimatedFeeLimit', { shouldUnregister: true });
    }, [register]);

    // watch selectedFee change and update local references
    const selectedFee = watch('selectedFee');
    useEffect(() => {
        if (selectedFeeRef.current === selectedFee) return;
        selectedFeeRef.current = selectedFee;
        const { feePerUnit, feeLimit, maxPriorityFeePerGas, maxFeePerGas } = getValues();
        feePerUnitRef.current = feePerUnit;
        feeLimitRef.current = feeLimit;
        maxPriorityFeePerGasRef.current = maxPriorityFeePerGas;
        maxFeePerGasRef.current = maxFeePerGas;
    }, [selectedFee, getValues]);

    // watch custom feePerUnit/feeLimit inputs change
    const feePerUnit = watch('feePerUnit');
    const feeLimit = watch('feeLimit');
    const baseFee = watch('baseFee');
    const maxPriorityFeePerGas = watch('maxPriorityFeePerGas');
    const maxFeePerGas = watch('maxFeePerGas');
    const estimatedFeeLimit = watch('estimatedFeeLimit');

    useEffect(() => {
        if (selectedFeeRef.current !== 'custom') return;

        let updateField: FieldPath<FormState> | undefined;
        if (feePerUnitRef.current !== feePerUnit) {
            feePerUnitRef.current = feePerUnit;
            updateField = 'feePerUnit';
        }

        if (feeLimitRef.current !== feeLimit) {
            feeLimitRef.current = feeLimit;
            updateField = 'feeLimit';
        }

        if (maxPriorityFeePerGasRef.current !== maxPriorityFeePerGas) {
            maxPriorityFeePerGasRef.current = maxPriorityFeePerGas;
            updateField = 'maxPriorityFeePerGas';
        }

        if (maxFeePerGasRef.current !== maxFeePerGas) {
            maxFeePerGasRef.current = maxFeePerGas;
            updateField = 'maxFeePerGas';
        }

        //compose
        if (updateField && composeRequest) {
            composeRequest(updateField);
        }
    }, [
        dispatch,
        estimatedFeeLimit,
        feePerUnit,
        feeLimit,
        maxPriorityFeePerGas,
        maxFeePerGas,
        errors.feePerUnit,
        errors.feeLimit,
        composeRequest,
        setValue,
    ]);

    // called from UI on click
    const changeFeeLevel = (level: FeeLevel['label']) => {
        if (selectedFeeRef.current === level || !feeInfo) return;

        let nextFeePerUnit;
        let nextFeeLimit;
        let nextMaxPriorityFeePerGas;
        let nextMaxFeePerGas;
        if (level === 'custom') {
            // switching to custom FeeLevel for the first time
            const currentLevel = feeInfo.levels.find(
                l => l.label === (selectedFeeRef.current || 'normal'),
            )!;
            // set custom values from a previously selected composed transaction
            // or from previously selected FeeLevel
            const transactionInfo = composedLevels?.[currentLevel.label];

            const hasNoError = !baseFee && transactionInfo && transactionInfo.type !== 'error';

            nextFeePerUnit = hasNoError ? transactionInfo.feePerByte : currentLevel.feePerUnit;
            nextFeeLimit = getValues('estimatedFeeLimit') || currentLevel.feeLimit || '';

            nextMaxPriorityFeePerGas =
                hasNoError && 'maxPriorityFeePerGas' in transactionInfo
                    ? transactionInfo.maxPriorityFeePerGas
                    : currentLevel.maxPriorityFeePerGas;
            nextMaxFeePerGas =
                hasNoError && isEip1559(transactionInfo)
                    ? transactionInfo.maxFeePerGas
                    : currentLevel.maxFeePerGas;
        } else if (
            selectedFeeRef.current === 'custom' &&
            (errors.feePerUnit ||
                errors.feeLimit ||
                errors.maxFeePerGas ||
                errors.maxPriorityFeePerGas)
        ) {
            // switching from custom FeeLevel which has an error
            // error should be cleared and levels should be precomposed again
            nextFeePerUnit = '';
            nextFeeLimit = '';
            clearErrors(['feePerUnit', 'feeLimit', 'maxPriorityFeePerGas', 'maxFeePerGas']);
            composeRequest?.();
        }

        setValue('selectedFee', level);
        // update local references
        if (typeof nextFeePerUnit === 'string') {
            feePerUnitRef.current = nextFeePerUnit;
            setValue('feePerUnit', nextFeePerUnit);
        }

        if (typeof nextFeeLimit === 'string') {
            feeLimitRef.current = nextFeeLimit;
            setValue('feeLimit', nextFeeLimit);
        }

        if (typeof nextMaxPriorityFeePerGas === 'string') {
            maxPriorityFeePerGasRef.current = nextMaxPriorityFeePerGas;
            setValue('maxPriorityFeePerGas', nextMaxPriorityFeePerGas);
        }

        if (typeof nextMaxFeePerGas === 'string') {
            maxFeePerGasRef.current = nextMaxFeePerGas;
            setValue('maxFeePerGas', nextMaxFeePerGas);
        }

        // on change callback
        onChange?.(selectedFeeRef.current, level);

        selectedFeeRef.current = selectedFee;
    };

    return {
        changeFeeLevel,
        selectedFee,
    };
};
