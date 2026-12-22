import { type ApprovalStatus } from '@suite-common/trading';
import {
    type ExchangeConfirmingFlowType,
    type ExchangeFlowStepParams,
} from '@suite-native/navigation';
import { type ExchangeFlowApprovalStatus } from '@suite-native/trading-types';
import { exhaustive } from '@trezor/type-utils';

export type ExchangeFlowStep = 'revoke' | 'approval' | 'preview';

export type ExchangeFlowGoToStep = (step: ExchangeFlowStepParams) => void;

export type ExchangeFlowNextStep = {
    step: ExchangeFlowStep;
    stepNumber: number;
};

export type ExchangeFlowStepCards = {
    lastFinishedStep: ExchangeFlowStep | undefined;
    currentStep: ExchangeFlowStep;
    currentStepNumber: number;
    stepCount: number;
    nextSteps: ExchangeFlowNextStep[];
};

type ExchangeFlowSteps = [ExchangeFlowStep, ...ExchangeFlowStep[]];

export type ExchangeFlowStatus = ExchangeFlowApprovalStatus | 'revoke_only' | undefined;

type GetExchangeFlowStepCardsParams = {
    approvalStatus: ExchangeFlowStatus;
    currentStep: ExchangeFlowStep | undefined;
};

export const getExchangeFlowSteps = (approvalStatus: ExchangeFlowStatus): ExchangeFlowSteps => {
    switch (approvalStatus) {
        case undefined:
            return ['preview'];
        case 'revoke_only':
            return ['revoke'];
        case 'needs_revoke':
            return ['revoke', 'approval', 'preview'];
        case 'needs_increase':
        case 'needs_approval':
            return ['approval', 'preview'];
        default:
            return exhaustive(approvalStatus);
    }
};

// The approval steps the swap of a selected quote goes through, undefined when the swap is the only step.
export const toExchangeFlowApprovalStatus = (
    approvalStatus: ApprovalStatus | null,
): ExchangeFlowApprovalStatus | undefined => {
    switch (approvalStatus) {
        case 'needs_approval':
        case 'needs_increase':
        case 'needs_revoke':
            return approvalStatus;
        case 'approved':
        case 'not_needed':
        case null:
            return undefined;
        default:
            return exhaustive(approvalStatus);
    }
};

type GetExchangeApprovalFlowStatusParams = {
    isAfterRevoke?: boolean;
    shouldIncreaseLimit?: boolean;
};

export const getExchangeApprovalFlowStatus = ({
    isAfterRevoke,
    shouldIncreaseLimit,
}: GetExchangeApprovalFlowStatusParams): ExchangeFlowApprovalStatus => {
    if (isAfterRevoke) {
        return 'needs_revoke';
    }

    if (shouldIncreaseLimit) {
        return 'needs_increase';
    }

    return 'needs_approval';
};

type GetExchangeConfirmingStepStatusParams = {
    flowType: ExchangeConfirmingFlowType;
    shouldIncreaseLimit?: boolean;
};

export const getExchangeConfirmingStepStatus = ({
    flowType,
    shouldIncreaseLimit,
}: GetExchangeConfirmingStepStatusParams): ExchangeFlowStatus => {
    if (flowType === 'revoke') {
        return 'revoke_only';
    }

    return getExchangeApprovalFlowStatus({
        isAfterRevoke: flowType === 'revoke-and-approve',
        shouldIncreaseLimit,
    });
};

export const getExchangeFlowStepCards = ({
    approvalStatus,
    currentStep,
}: GetExchangeFlowStepCardsParams): ExchangeFlowStepCards => {
    const steps = getExchangeFlowSteps(approvalStatus);
    const [firstStep] = steps;
    // A step outside of this flow (e.g. revoke when no revoke is needed) falls back to the first one.
    const resolvedCurrentStep =
        currentStep && steps.includes(currentStep) ? currentStep : firstStep;
    const currentStepIndex = steps.indexOf(resolvedCurrentStep);

    return {
        lastFinishedStep: steps[currentStepIndex - 1],
        currentStep: resolvedCurrentStep,
        currentStepNumber: currentStepIndex + 1,
        stepCount: steps.length,
        nextSteps: steps.slice(currentStepIndex + 1).map((step, index) => ({
            step,
            stepNumber: currentStepIndex + index + 2,
        })),
    };
};
