import { type ExchangeFlowStepParams } from '@suite-native/navigation';
import { type ExchangeFlowApprovalStatus } from '@suite-native/trading-types';

import {
    type ExchangeFlowStatus,
    type ExchangeFlowStep,
    getExchangeApprovalFlowStatus,
    getExchangeConfirmingStepStatus,
    getExchangeFlowCurrentStep,
    getExchangeFlowStatus,
    getExchangeFlowStepCards,
    getExchangeFlowSteps,
    toExchangeFlowApprovalStatus,
} from './exchangeFlowSteps';

describe('getExchangeFlowSteps', () => {
    it.each([
        [undefined, ['preview']],
        ['revoke_only', ['revoke']],
        ['needs_revoke', ['revoke', 'approval', 'preview']],
        ['needs_increase', ['approval', 'preview']],
        ['needs_approval', ['approval', 'preview']],
    ] as const)('returns steps for %s', (approvalStatus, expectedSteps) => {
        expect(getExchangeFlowSteps(approvalStatus)).toEqual(expectedSteps);
    });
});

describe('toExchangeFlowApprovalStatus', () => {
    it.each([
        ['needs_approval', 'needs_approval'],
        ['needs_increase', 'needs_increase'],
        ['needs_revoke', 'needs_revoke'],
        ['approved', undefined],
        ['not_needed', undefined],
        [null, undefined],
    ] as const)('maps %s to %s', (approvalStatus, expectedFlowApprovalStatus) => {
        expect(toExchangeFlowApprovalStatus(approvalStatus)).toBe(expectedFlowApprovalStatus);
    });
});

describe('getExchangeApprovalFlowStatus', () => {
    it.each([
        [{}, 'needs_approval'],
        [{ shouldIncreaseLimit: true }, 'needs_increase'],
        [{ isAfterRevoke: true }, 'needs_revoke'],
        [{ isAfterRevoke: true, shouldIncreaseLimit: true }, 'needs_revoke'],
    ] as const)('returns the approval status for %o', (params, expectedApprovalStatus) => {
        expect(getExchangeApprovalFlowStatus(params)).toBe(expectedApprovalStatus);
    });
});

describe('getExchangeConfirmingStepStatus', () => {
    it.each([
        [{ flowType: 'revoke' }, 'revoke_only'],
        [{ flowType: 'revoke', shouldIncreaseLimit: true }, 'revoke_only'],
        [{ flowType: 'revoke-and-approve' }, 'needs_revoke'],
        [{ flowType: 'approve' }, 'needs_approval'],
        [{ flowType: 'approve', shouldIncreaseLimit: true }, 'needs_increase'],
    ] as const)('returns the step status for %o', (params, expectedStepStatus) => {
        expect(getExchangeConfirmingStepStatus(params)).toBe(expectedStepStatus);
    });
});

describe('getExchangeFlowStepCards', () => {
    it('defaults to the first step when there is no current step', () => {
        expect(
            getExchangeFlowStepCards({ approvalStatus: 'needs_revoke', currentStep: undefined }),
        ).toEqual({
            stepCount: 3,
            cards: [
                { step: 'revoke', role: 'current', stepNumber: 1 },
                { step: 'approval', role: 'next', stepNumber: 2 },
                { step: 'preview', role: 'next', stepNumber: 3 },
            ],
        });
    });

    it('returns the previous step as finished in the middle of the flow', () => {
        expect(
            getExchangeFlowStepCards({ approvalStatus: 'needs_revoke', currentStep: 'approval' }),
        ).toEqual({
            stepCount: 3,
            cards: [
                { step: 'revoke', role: 'finished', stepNumber: 1 },
                { step: 'approval', role: 'current', stepNumber: 2 },
                { step: 'preview', role: 'next', stepNumber: 3 },
            ],
        });
    });

    it('hides the steps before the last finished one', () => {
        expect(
            getExchangeFlowStepCards({ approvalStatus: 'needs_revoke', currentStep: 'preview' }),
        ).toEqual({
            stepCount: 3,
            cards: [
                { step: 'revoke', role: 'hidden', stepNumber: 1 },
                { step: 'approval', role: 'finished', stepNumber: 2 },
                { step: 'preview', role: 'current', stepNumber: 3 },
            ],
        });
    });

    it('falls back to the first step when the step is not part of the flow', () => {
        expect(
            getExchangeFlowStepCards({ approvalStatus: 'needs_increase', currentStep: 'revoke' }),
        ).toEqual({
            stepCount: 2,
            cards: [
                { step: 'approval', role: 'current', stepNumber: 1 },
                { step: 'preview', role: 'next', stepNumber: 2 },
            ],
        });
    });
});

describe('getExchangeFlowCurrentStep', () => {
    it.each([
        [{ type: 'preview' }, 'preview'],
        [{ type: 'approval' }, 'approval'],
        [{ type: 'revoke' }, 'revoke'],
        [{ type: 'confirming', flowType: 'approve' }, 'approval'],
        [{ type: 'confirming', flowType: 'revoke' }, 'revoke'],
        [{ type: 'confirming', flowType: 'revoke-and-approve' }, 'revoke'],
    ] satisfies [ExchangeFlowStepParams, ExchangeFlowStep][])(
        'returns the card step of %j',
        (step, expected) => {
            expect(getExchangeFlowCurrentStep(step)).toBe(expected);
        },
    );
});

describe('getExchangeFlowStatus', () => {
    it.each([
        [{ type: 'preview' }, undefined, false, undefined],
        [{ type: 'preview', isApproved: true }, undefined, false, 'needs_approval'],
        [{ type: 'preview', isApproved: true }, 'needs_revoke', false, 'needs_revoke'],
        [{ type: 'approval', shouldIncreaseLimit: true }, undefined, false, 'needs_increase'],
        [{ type: 'approval', isAfterRevoke: true }, undefined, false, 'needs_revoke'],
        [{ type: 'approval' }, 'needs_increase', false, 'needs_increase'],
        [{ type: 'revoke', shouldIncreaseLimit: true }, undefined, false, 'needs_revoke'],
        [{ type: 'revoke' }, 'needs_revoke', false, 'revoke_only'],
        [{ type: 'confirming', flowType: 'revoke' }, 'needs_revoke', false, 'revoke_only'],
        [{ type: 'confirming', flowType: 'approve' }, undefined, true, 'needs_increase'],
        [{ type: 'confirming', flowType: 'approve' }, 'needs_revoke', true, 'needs_revoke'],
    ] satisfies [
        ExchangeFlowStepParams,
        ExchangeFlowApprovalStatus | undefined,
        boolean,
        ExchangeFlowStatus,
    ][])(
        'returns the status of %j stored as %s with preapproved limit %s',
        (step, storedStatus, hasPreapprovedLimit, expected) => {
            expect(getExchangeFlowStatus({ step, storedStatus, hasPreapprovedLimit })).toBe(
                expected,
            );
        },
    );
});
