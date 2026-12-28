import { useEffect, useRef, useState } from 'react';
import { type UseFormReturn, useWatch } from 'react-hook-form';

import { useFees } from '@suite/fees';
import { isTranslationKey, useTranslation } from '@suite/intl';
import { useStakingOperation } from '@suite-common/earn-staking';
import {
    STAKING_FEE_LEVEL_LABELS,
    type StakingAmount,
    type StakingOperation,
    type StakingOperationOptions,
    type StakingProductId,
} from '@suite-common/earn-staking-common';
import { type StakeModalFlow } from '@suite-common/suite-types/src/staking';
import { COMPOSE_ERROR_TYPES } from '@suite-common/wallet-constants';
import { selectRawNetworkFeeInfo } from '@suite-common/wallet-core';
import { type Account, type StakeFormState } from '@suite-common/wallet-types';
import { getConvertedOrDefaultFeeInfo } from '@suite-common/wallet-utils';
import { type FeeLevel } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { isEip1559 } from '@trezor/network-ethereum-suite-common';
import { type PrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';
import { isArrayMember } from '@trezor/utils';

import { submitStakingStepThunk } from '#src/actions/wallet/staking/submitStakingStepThunk';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useCustomFeeValidation } from '#src/hooks/wallet/form/useCustomFeeValidation';
import { CRYPTO_INPUT, FIAT_INPUT } from '#src/types/earn/earnFormFields';
import { toStakingCustomFee } from '#src/utils/earn/stakingFormUtils';

const AMOUNT_FIELDS = [CRYPTO_INPUT, FIAT_INPUT] as const;

type StakingFormErrorField = (typeof AMOUNT_FIELDS)[number];

// Cheapest first: a level the balance cannot pay gives way to the nearest one it can.
const NETWORK_FEE_LEVELS = ['low', 'normal', 'high'] as const satisfies FeeLevel['label'][];

// A level error the form can name under its input; any other gets the retry banner.
const getLevelFormError = (level: PrecomposedTransaction | undefined) => {
    if (level?.type !== 'error' || level.errorMessage === undefined) return null;

    const { id } = level.errorMessage;

    if (
        !isTranslationKey(id) ||
        id === 'TR_STAKE_TX_PREPARATION_FAILED' ||
        id === 'TR_GENERIC_ERROR_TITLE'
    ) {
        return null;
    }

    return { id, values: level.errorMessage.values };
};

type StakingOperationFormValues = Pick<
    StakeFormState,
    | 'selectedFee'
    | 'feePerUnit'
    | 'feeLimit'
    | 'estimatedFeeLimit'
    | 'maxFeePerGas'
    | 'maxPriorityFeePerGas'
    | 'outputs'
> &
    Partial<Pick<StakeFormState, typeof CRYPTO_INPUT | typeof FIAT_INPUT | 'setMaxOutputId'>>;

type PendingSubmit = {
    submittedValuesKey: string;
    abandon: () => void;
};

type UseStakingFormOperationParams<TFormValues extends StakingOperationFormValues> = {
    methods: UseFormReturn<TFormValues>;
    account: Account;
    productId: StakingProductId | null;
    operation: StakingOperation;
    /** Null for an operation that takes none; the form passes an amount only once it is valid. */
    amount: StakingAmount | null;
    options?: StakingOperationOptions;
    isEnabled: boolean;
    errorField?: StakingFormErrorField;
    /** The flow of the stake form, which a cancelled or failed signing returns to. */
    stakeFlow?: StakeModalFlow;
};

export const useStakingFormOperation = <TFormValues extends StakingOperationFormValues>({
    methods,
    account,
    productId,
    operation,
    amount,
    options,
    isEnabled,
    errorField = CRYPTO_INPUT,
    stakeFlow,
}: UseStakingFormOperationParams<TFormValues>) => {
    const { dispatch } = useServices(injectDispatch);
    const { translationString } = useTranslation();

    // Same assertion as in `useFees`: generic field paths do not narrow to the shared fields.
    const form = methods as unknown as UseFormReturn<StakingOperationFormValues>;
    const { control, setValue, setError, clearErrors, getFieldState, getValues } = form;

    const [feePerUnit, feeLimit, maxFeePerGas, maxPriorityFeePerGas] = useWatch({
        control,
        name: ['feePerUnit', 'feeLimit', 'maxFeePerGas', 'maxPriorityFeePerGas'],
    });

    const rawFeeInfo = useSelector(state => selectRawNetworkFeeInfo(state, account.symbol));
    const feeInfo = getConvertedOrDefaultFeeInfo({
        networkType: account.networkType,
        feeInfo: rawFeeInfo,
    });

    // The level the custom one starts from, shown as the custom level until the engine priced it.
    const [customLevelSeed, setCustomLevelSeed] = useState<FeeLevel['label'] | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const pendingSubmitRef = useRef<PendingSubmit | null>(null);

    const { changeFeeLevel, selectedFee: watchedFee } = useFees({
        defaultValue: 'normal',
        feeInfo,
        onChange: (previous, current) => {
            if (current === 'custom') setCustomLevelSeed(previous ?? 'normal');
        },
        ...form,
    });
    const selectedFee = watchedFee ?? 'normal';

    const customFee = toStakingCustomFee({
        selectedFee,
        feePerUnit,
        feeLimit,
        maxFeePerGas,
        maxPriorityFeePerGas,
        networkType: account.networkType,
        isEip1559: feeInfo.levels.length > 0 && isEip1559(feeInfo.levels[0]),
    });

    const { hasCustomFeeErrors, validateCustomFee } = useCustomFeeValidation(form, {
        feeInfo,
        networkType: account.networkType,
    });
    const isCustomFeeValid =
        selectedFee !== 'custom' || (customFee !== undefined && !hasCustomFeeErrors);

    const {
        composedLevels,
        step,
        signRequest,
        isComposing,
        error,
        retryPreparation,
        cancel: cancelSigning,
        discard: discardSession,
    } = useStakingOperation({
        accountKey: account.key,
        productId,
        operation,
        amount,
        options,
        customFee,
        enabled: isEnabled,
    });

    const selectedLevel = composedLevels?.[selectedFee];
    const customSeedLevel =
        customLevelSeed === null ? undefined : composedLevels?.[customLevelSeed];
    const pickerLevels =
        composedLevels !== null &&
        selectedFee === 'custom' &&
        composedLevels.custom === undefined &&
        customSeedLevel !== undefined
            ? { ...composedLevels, custom: customSeedLevel }
            : (composedLevels ?? undefined);

    const levelFormError = getLevelFormError(selectedLevel);
    const levelErrorMessage =
        levelFormError === null
            ? null
            : translationString(levelFormError.id, levelFormError.values);

    const hasComposeError =
        error?.kind === 'plan-failed' ||
        error?.kind === 'compose-failed' ||
        (selectedLevel?.type === 'error' && levelFormError === null);

    useEffect(() => {
        if (levelErrorMessage !== null) {
            setError(errorField, { type: COMPOSE_ERROR_TYPES.COMPOSE, message: levelErrorMessage });

            return;
        }

        AMOUNT_FIELDS.forEach(field => {
            if (getFieldState(field).error?.type === COMPOSE_ERROR_TYPES.COMPOSE) {
                clearErrors(field);
            }
        });
    }, [levelErrorMessage, errorField, setError, clearErrors, getFieldState]);

    // Before the user picked a level, or on Max, a level the
    // balance cannot pay gives way to the cheapest one it can.
    useEffect(() => {
        if (composedLevels === null) return;

        const { selectedFee: pickedFee, setMaxOutputId } = getValues();

        const isSwitchAllowed =
            !pickedFee || (typeof setMaxOutputId === 'number' && pickedFee !== 'custom');

        if (!isSwitchAllowed || composedLevels[pickedFee ?? 'normal']?.type !== 'error') return;

        const payableFee = NETWORK_FEE_LEVELS.find(
            label => composedLevels[label] !== undefined && composedLevels[label].type !== 'error',
        );

        if (payableFee !== undefined) setValue('selectedFee', payableFee);
    }, [composedLevels, getValues, setValue]);

    const estimatedFeeLimit =
        selectedLevel?.type === 'final' ? selectedLevel.estimatedFeeLimit : undefined;

    // The custom fee starts from the limit the engine estimated.
    useEffect(() => {
        if (estimatedFeeLimit !== undefined) setValue('estimatedFeeLimit', estimatedFeeLimit);
    }, [estimatedFeeLimit, setValue]);

    const stakingFeeLevel = isArrayMember(selectedFee, STAKING_FEE_LEVEL_LABELS)
        ? selectedFee
        : null;
    const selectedStakingLevel =
        step !== null && 'composed' in step && stakingFeeLevel !== null
            ? (step.composed.feeLevels[stakingFeeLevel] ?? null)
            : null;

    const canSubmit =
        signRequest !== null &&
        stakingFeeLevel !== null &&
        selectedLevel?.type === 'final' &&
        isCustomFeeValid;

    const abandonSubmit = () => {
        pendingSubmitRef.current?.abandon();
        pendingSubmitRef.current = null;
        cancelSigning();
    };

    const submittedValuesKey = JSON.stringify({ amount, options, customFee, selectedFee });

    useEffect(() => {
        const pendingSubmit = pendingSubmitRef.current;

        if (pendingSubmit !== null && pendingSubmit.submittedValuesKey !== submittedValuesKey) {
            abandonSubmit();
        }
    });

    const submit = () => {
        if (
            signRequest === null ||
            stakingFeeLevel === null ||
            selectedLevel?.type !== 'final' ||
            !isCustomFeeValid ||
            pendingSubmitRef.current !== null
        ) {
            return;
        }

        let isAbandoned = false;
        let abortRequest = () => {};

        const pendingSubmit: PendingSubmit = {
            submittedValuesKey,
            abandon: () => {
                isAbandoned = true;
                abortRequest();
            },
        };

        const submitValidFee = async () => {
            if ((await validateCustomFee()) && !isAbandoned) {
                const request = dispatch(
                    submitStakingStepThunk({ signRequest, feeLevel: stakingFeeLevel, stakeFlow }),
                );

                abortRequest = () => request.abort();

                await request;
            }

            if (pendingSubmitRef.current === pendingSubmit) {
                pendingSubmitRef.current = null;
            }

            setIsSubmitting(false);
        };

        pendingSubmitRef.current = pendingSubmit;
        setIsSubmitting(true);
        void submitValidFee();
    };

    const discard = () => {
        abandonSubmit();
        discardSession();
    };

    return {
        composedLevels: pickerLevels,
        selectedFee,
        feeInfo,
        changeFeeLevel,
        isComposing,
        hasComposeError,
        retryPreparation,
        /** What the selected level spends on the fee, and the most it leaves to stake. */
        selectedLevelFee: selectedStakingLevel?.fee ?? null,
        selectedLevelMax: selectedStakingLevel?.max ?? null,
        canSubmit,
        isCustomFeeValid,
        isSubmitting,
        submit,
        abandonSubmit,
        discard,
    };
};
