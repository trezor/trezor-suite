import { useCallback, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';

import { useIsFocused } from '@react-navigation/native';

import {
    type StakingRootState,
    toPrecomposedLevels,
    useStakingOperation,
} from '@suite-common/earn-staking';
import { type ComposedStakingStep, type StakingAmount } from '@suite-common/earn-staking-common';
import { type NetworkType } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    type FeesRootState,
    type FormDraftRootState,
    formDraftActions,
    selectAccountByKey,
    selectFormDraft,
    selectIsEip1559Fee,
} from '@suite-common/wallet-core';
import { type AccountKey, type FormState } from '@suite-common/wallet-types';
import { getFormDraftKey } from '@suite-common/wallet-utils';
import {
    type CustomFeeLevelBuilder,
    getFeeAvailability,
} from '@suite-native/transaction-management';
import { useServices } from '@trezor/dependency-injection';
import {
    type PrecomposedLevels,
    isFinalPrecomposedTransaction,
} from '@trezor/network-module-suite-common-types';
import { useFreshRef } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { type EarnFees } from '../../components/earn/EarnFeeSection';
import { updateEarnSelectedFeeLevelThunk } from '../../thunks/earn/updateEarnSelectedFeeLevelThunk';
import { type EarnFormDraftPrefix } from '../../types';
import { validateEarnCustomFee } from '../../utils/earn/validateEarnCustomFee';
import { getStakingCustomFeePreview } from '../../utils/staking/getStakingCustomFeePreview';
import { getStakingFeeEstimationFailure } from '../../utils/staking/getStakingFeeEstimationFailure';
import { EMPTY_STAKING_FEE_DRAFT, getStakingFeeChoice } from '../../utils/staking/stakingFeeChoice';
import {
    STAKING_FLOW_OPERATIONS,
    selectStakingFlowProductId,
} from '../../utils/staking/stakingFlow';
import { useEarnFeeAnalytics } from '../earn/useEarnFeeAnalytics';
import { useFeeSelectorLevels } from '../earn/useFeeSelectorLevels';

const NO_FEE_LEVELS: PrecomposedLevels = {};

// A custom gas limit below the estimate the transaction was composed with would run out of gas.
const toFeeSelectorLevels = (
    composedStep: ComposedStakingStep,
    networkType: NetworkType | undefined,
): PrecomposedLevels => {
    const levels = toPrecomposedLevels(composedStep);

    if (networkType !== 'ethereum') {
        return levels;
    }

    if (!isFinalPrecomposedTransaction(levels.custom)) {
        return levels;
    }

    return { ...levels, custom: validateEarnCustomFee(levels.custom) };
};

type UseStakingFormOperationParams = {
    accountKey: AccountKey;
    stakeType: EarnFormDraftPrefix;
    amount: StakingAmount | null;
    isEnabled: boolean;
};

type StakingFormOperationRootState = StakingRootState &
    AccountsRootState &
    FeesRootState &
    FormDraftRootState;

/**
 * The staking operation a form screen prepares. The engine plans and prices it on the form's
 * amount and on the fee picked in the fee selector, and the review screen signs the quote this
 * leaves in the session.
 */
export const useStakingFormOperation = ({
    accountKey,
    stakeType,
    amount,
    isEnabled,
}: UseStakingFormOperationParams) => {
    const { dispatch } = useServices(injectDispatch);
    const isFocused = useIsFocused();

    const account = useSelector((state: StakingFormOperationRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const productId = useSelector((state: StakingFormOperationRootState) =>
        selectStakingFlowProductId(state, accountKey, stakeType),
    );
    const isEip1559 = useSelector((state: StakingFormOperationRootState) =>
        selectIsEip1559Fee(state, account?.symbol),
    );
    const networkType = account?.networkType;

    const formDraftKey = getFormDraftKey(stakeType, accountKey);
    const feeDraft = useSelector((state: StakingFormOperationRootState) =>
        selectFormDraft<FormState>(state, formDraftKey),
    );

    useEffect(() => {
        dispatch(
            formDraftActions.storeDraft({ key: formDraftKey, formDraft: EMPTY_STAKING_FEE_DRAFT }),
        );

        return () => {
            dispatch(formDraftActions.removeDraft({ key: formDraftKey }));
        };
    }, [dispatch, formDraftKey]);

    const { feeLevel, customFee } = getStakingFeeChoice({ feeDraft, networkType, isEip1559 });

    // A form under another screen, as under the review of its own quote, holds that quote.
    const isPreparing = isEnabled && isFocused;

    const { step, signRequest, isComposing, error, retryPreparation, discard } =
        useStakingOperation({
            accountKey,
            productId,
            operation: STAKING_FLOW_OPERATIONS[stakeType],
            amount,
            customFee,
            enabled: isPreparing,
        });

    const composedStep = step !== null && 'composed' in step ? step.composed : null;

    // The selector shows no fee of an earlier quote while the engine prices the next one.
    const feeLevels = useMemo(
        () =>
            composedStep === null || isComposing
                ? NO_FEE_LEVELS
                : toFeeSelectorLevels(composedStep, networkType),
        [composedStep, isComposing, networkType],
    );

    useFeeSelectorLevels({ feeLevels, isPaused: !isPreparing });

    const discardRef = useFreshRef(discard);

    useEffect(() => () => discardRef.current(), [discardRef]);

    const selectedLevel = feeLevels[feeLevel];
    const isFeeReady = signRequest !== null && isFinalPrecomposedTransaction(selectedLevel);

    const feeFailure = getStakingFeeEstimationFailure({ error, normalLevel: feeLevels.normal });

    const { isFeeUnavailable } = getFeeAvailability({
        feeLevels,
        selectedFee: feeLevel,
        isLoading: isComposing,
    });

    const retryFeeEstimation = useEarnFeeAnalytics({
        contextKey: formDraftKey,
        flow: stakeType,
        networkSymbol: account?.symbol,
        isEnabled: isPreparing,
        hasEstimationError: feeFailure !== null,
        feeFailure: feeFailure ?? undefined,
        isFeeUnavailable,
        isReady: isFeeReady,
        retry: retryPreparation,
    });

    const pricedLevel = feeLevels.normal;
    const availableBalance = account?.availableBalance;

    // The selector tells one builder from the next by identity.
    const getCustomFeeLevel = useCallback<CustomFeeLevelBuilder>(
        customFeeLevel =>
            availableBalance === undefined
                ? undefined
                : getStakingCustomFeePreview({ pricedLevel, customFeeLevel, availableBalance }),
        [pricedLevel, availableBalance],
    );

    const fees: EarnFees = {
        formDraft: feeDraft,
        formDraftKey,
        selectedFee: feeLevel,
        getCustomFeeLevel,
        hasFeeEstimationError: feeFailure !== null,
        isComposingFeeLevels: isComposing,
        retryFeeEstimation,
        updateFeeLevelThunk: updateEarnSelectedFeeLevelThunk,
    };

    return {
        fees,
        isFeeReady,
        feeInBaseUnits: isFeeReady ? selectedLevel.fee : null,
    };
};
