import { type ApprovalStatus } from '@suite-common/trading';
import {
    type ExchangeConfirmingFlowType,
    type ExchangeFlowStepParams,
} from '@suite-native/navigation';
import { type ExchangeFlowApprovalStatus } from '@suite-native/trading-types';
import { exhaustive } from '@trezor/type-utils';

export type ExchangeFlowStep = 'revoke' | 'approval' | 'preview';

export type ExchangeFlowGoToStep = (step: ExchangeFlowStepParams) => void;

export type ExchangeFlowStepCardRole = 'hidden' | 'finished' | 'current' | 'next';

export type ExchangeFlowStepCard = {
    step: ExchangeFlowStep;
    role: ExchangeFlowStepCardRole;
    stepNumber: number;
};

export type ExchangeFlowStepCards = {
    stepCount: number;
    cards: ExchangeFlowStepCard[];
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

const getStepCardRole = (index: number, currentIndex: number): ExchangeFlowStepCardRole => {
    if (index === currentIndex) {
        return 'current';
    }

    if (index > currentIndex) {
        return 'next';
    }

    return index === currentIndex - 1 ? 'finished' : 'hidden';
};

export const getExchangeFlowStepCards = ({
    approvalStatus,
    currentStep,
}: GetExchangeFlowStepCardsParams): ExchangeFlowStepCards => {
    const steps = getExchangeFlowSteps(approvalStatus);
    // A step outside of this flow (e.g. revoke when no revoke is needed) falls back to the first one.
    const currentIndex =
        currentStep && steps.includes(currentStep) ? steps.indexOf(currentStep) : 0;

    return {
        stepCount: steps.length,
        cards: steps.map((step, index) => ({
            step,
            role: getStepCardRole(index, currentIndex),
            stepNumber: index + 1,
        })),
    };
};

export const getExchangeFlowCurrentStep = (step: ExchangeFlowStepParams): ExchangeFlowStep => {
    if (step.type !== 'confirming') {
        return step.type;
    }

    return step.flowType === 'approve' ? 'approval' : 'revoke';
};

type GetExchangeFlowStatusParams = {
    step: ExchangeFlowStepParams;
    storedStatus: ExchangeFlowApprovalStatus | undefined;
    hasPreapprovedLimit: boolean;
};

export const getExchangeFlowStatus = ({
    step,
    storedStatus,
    hasPreapprovedLimit,
}: GetExchangeFlowStatusParams): ExchangeFlowStatus => {
    switch (step.type) {
        case 'preview':
            return storedStatus ?? (step.isApproved ? 'needs_approval' : undefined);
        case 'approval':
            return (
                storedStatus ??
                getExchangeApprovalFlowStatus({
                    isAfterRevoke: step.isAfterRevoke,
                    shouldIncreaseLimit: step.shouldIncreaseLimit,
                })
            );
        case 'revoke':
            return step.shouldIncreaseLimit ? 'needs_revoke' : 'revoke_only';
        case 'confirming': {
            const confirmingStatus = getExchangeConfirmingStepStatus({
                flowType: step.flowType,
                shouldIncreaseLimit: hasPreapprovedLimit,
            });

            return confirmingStatus === 'revoke_only'
                ? confirmingStatus
                : (storedStatus ?? confirmingStatus);
        }
        default:
            return exhaustive(step);
    }
};
