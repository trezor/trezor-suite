import { useEffect, useState } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { isDeviceConnected, useDevice } from '@suite/device';
import { openDeferredModal } from '@suite/modal';
import {
    type StakingOperationError,
    discardStakingSessionThunk,
    formatStakingAmount,
    isStakingReviewStep,
} from '@suite-common/earn-staking';
import { useTronStakingStats } from '@suite-common/earn-staking-api';
import { type StakingProductId, getTronResourceOption } from '@suite-common/earn-staking-common';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    TRON_FLOW_STEPS,
    TRON_REPRESENTATIVE_TERMS_OF_SERVICE_URLS,
    type TronFlow,
    type TronStakeStepId,
    getCurrentVoteAllocations,
} from '@suite-common/wallet-core';
import { type Account, type TronResourceType } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { useFreshRef } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';
import { isArrayMember } from '@trezor/utils';

import { submitStakingStepThunk } from '#src/actions/wallet/staking/submitStakingStepThunk';

import { type useTronStakeForm } from './useTronStakeForm';
import { type TronStakeOperation } from './useTronStakeOperation';
import { getVotingDelegationAnalyticsValue, parseVoteAllocations } from '../utils/voteUtils';

// What stops a submit after its quote: the prices and refusals before it belong to the fees.
const SUBMIT_ERROR_KINDS: readonly StakingOperationError['kind'][] = [
    'sign-failed',
    'broadcast-failed',
    'expired',
    'confirmation-failed',
    'replaced',
];

export type TronStakeSubmittedAmount = { amount: string; resourceType?: TronResourceType };

export type TronStakeFreezeResult = { amount: string; resourceType: TronResourceType };

interface UseTronStakeActionsProps {
    account: Account;
    form: ReturnType<typeof useTronStakeForm>;
    flow: TronFlow;
    operation: TronStakeOperation;
}

export interface TronStakeActions {
    step: TronStakeStepId;
    submitAction: () => Promise<void>;
    /** A quote of the current step stands, at a fee the balance pays. */
    canSubmit: boolean;
    isSubmitting: boolean;
    error: StakingOperationError | null;
    pendingTxid: string | null;
    freeze: TronStakeFreezeResult | null;
    submitted: TronStakeSubmittedAmount | null;
    productId: StakingProductId | null;
}

export const useTronStakeActions = ({
    account,
    form,
    flow,
    operation,
}: UseTronStakeActionsProps): TronStakeActions => {
    const { device } = useDevice();
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { stats } = useTronStakingStats();
    const { session, step: currentStep, signRequest, composedLevels, sessionKey } = operation;

    const [isSubmitPending, setIsSubmitPending] = useState(false);
    const [chainFailure, setChainFailure] = useState<StakingOperationError | null>(null);

    const flowSteps: readonly TronStakeStepId[] = TRON_FLOW_STEPS[flow];
    const firstStep: TronStakeStepId = TRON_FLOW_STEPS[flow][0];

    const getStep = (): TronStakeStepId => {
        if (session === null) return firstStep;
        if (currentStep === null) return 'complete';

        if (isArrayMember(currentStep.id, flowSteps)) {
            return currentStep.id;
        }

        return firstStep;
    };

    const step = getStep();
    const isComplete = step === 'complete';
    const completeSessionId = isComplete && session !== null ? session.id : null;

    useEffect(
        () => () => {
            if (sessionKey !== null && completeSessionId !== null) {
                void dispatch(
                    discardStakingSessionThunk({ sessionKey, sessionId: completeSessionId }),
                );
            }
        },
        [sessionKey, completeSessionId, dispatch],
    );

    const stepError =
        operation.error !== null && SUBMIT_ERROR_KINDS.includes(operation.error.kind)
            ? operation.error
            : null;

    const failedStepSessionId =
        session !== null && currentStep?.status === 'failed' ? session.id : null;
    const failureRef = useFreshRef({ error: stepError, plan: operation.retryPreparation });

    useEffect(() => {
        if (failedStepSessionId === null) return;

        setChainFailure(failureRef.current.error);
        failureRef.current.plan();
    }, [failedStepSessionId, failureRef]);

    const pendingTxid = currentStep?.status === 'awaiting' ? currentStep.txid : null;
    const isSubmitting =
        isSubmitPending || (currentStep !== null && isStakingReviewStep(currentStep));
    const canSubmit = signRequest !== null && composedLevels?.normal?.type === 'final';

    const plan = session?.plan ?? null;
    const planAmount =
        plan?.amount == null
            ? ''
            : formatStakingAmount({ amount: plan.amount, networkSymbol: account.symbol });
    const planResource = plan === null ? null : getTronResourceOption(plan.options);

    const isSent =
        session?.steps.some(({ status }) => status === 'awaiting' || status === 'done') ?? false;
    const freeze =
        flow === 'stake' && isSent && planResource !== null
            ? { amount: planAmount, resourceType: planResource }
            : null;
    const submitted = isSent
        ? { amount: planAmount, ...(planResource === null ? {} : { resourceType: planResource }) }
        : null;

    const productId = plan?.productId ?? operation.productId;

    const requestVoteConsent = async ({ path: devicePath }: TrezorDevice) => {
        const allocations = parseVoteAllocations(form.methods.getValues('voteAllocations'));
        const votedAddresses = getCurrentVoteAllocations(account).map(({ address }) => address);

        const newRepresentatives = allocations.flatMap(({ address, count }) => {
            const representative = stats.data?.find(candidate => candidate.address === address);
            const termsOfServiceUrl = TRON_REPRESENTATIVE_TERMS_OF_SERVICE_URLS[address];
            const isNewlyVotedFor = count > 0 && !votedAddresses.includes(address);

            return representative && termsOfServiceUrl && isNewlyVotedFor
                ? [{ address, name: representative.name, termsOfServiceUrl }]
                : [];
        });

        if (newRepresentatives.length === 0) return true;

        const isConsentGiven = Boolean(
            await dispatch(
                openDeferredModal(
                    { type: 'tron-vote-consent', representatives: newRepresentatives },
                    { devicePath, cancelWith: false },
                ),
            ),
        );

        if (!isConsentGiven) {
            analytics.report({
                type: events.stakingUpdateProviderEvent.name,
                payload: {
                    action: 'cancel',
                    step: 'stake-form-modal',
                    networkSymbol: account.symbol,
                    votingDelegation: getVotingDelegationAnalyticsValue(allocations, stats.data),
                },
            });
        }

        return isConsentGiven;
    };

    const submitAction = async () => {
        if (signRequest === null) return;

        if (step === 'vote' && isDeviceConnected(device)) {
            const isConsentGiven = await requestVoteConsent(device);

            if (!isConsentGiven) return;
        }

        setChainFailure(null);
        setIsSubmitPending(true);
        await dispatch(submitStakingStepThunk({ signRequest, feeLevel: 'normal' }));
        setIsSubmitPending(false);
    };

    return {
        step,
        submitAction,
        canSubmit,
        isSubmitting,
        error: stepError ?? chainFailure,
        pendingTxid,
        freeze,
        submitted,
        productId,
    };
};
