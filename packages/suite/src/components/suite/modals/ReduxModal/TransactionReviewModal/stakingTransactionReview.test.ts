import { type StakingReview, type StakingReviewStep } from '@suite-common/earn-staking';
import { mockStakingSession, mockStakingSigningStep } from '@suite-common/earn-staking/mocks';
import { type StakingOperation, stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingErrorFeeLevel,
    mockStakingFeeLevels,
    mockStakingFinalFeeLevel,
    mockStakingPlan,
} from '@suite-common/earn-staking-common/mocks';
import { DEFAULT_PAYMENT } from '@suite-common/wallet-constants';
import { type StakeType } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { toStakingTxReviewState } from './stakingTransactionReview';

const POOL_ADDRESS = '0xD523794C879D9eC028960a231F866758e405bE34';
const SIGNING_STARTED_AT = 1_777_000_000_000;

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const halfEth = stakingAmountSchema.parse('500000000000000000');
const fee = stakingAmountSchema.parse('462000000000000');

// An unstake as the EVM kit prices it: nothing but the fee leaves the balance, and the amount of
// the operation is the output.
const unstakeComposed = mockComposedStakingStep({
    feeLevels: mockStakingFeeLevels({
        normal: mockStakingFinalFeeLevel({ fee, totalSpent: fee }),
    }),
    outputs: [{ address: POOL_ADDRESS, amount: halfEth }],
});

const signingStep = (overrides: Parameters<typeof mockStakingSigningStep>[0] = {}) =>
    mockStakingSigningStep({
        id: 'unstake',
        kind: 'unstake',
        composed: unstakeComposed,
        signingStartedAt: SIGNING_STARTED_AT,
        ...overrides,
    });

const reviewOf = (
    step: StakingReviewStep,
    operation: StakingOperation = 'unstake',
): StakingReview => ({
    session: mockStakingSession({
        accountKey: account.key,
        plan: mockStakingPlan({ operation }),
        steps: [step],
    }),
    step,
});

describe('toStakingTxReviewState', () => {
    it('reviews the amount of the operation, which the fee level leaves out of what is spent', () => {
        const state = toStakingTxReviewState({ review: reviewOf(signingStep()), account });

        expect(state?.precomposedTx).toMatchObject({
            type: 'final',
            fee,
            totalSpent: '500462000000000000',
            feePerByte: '2.1',
            feeLimit: '220000',
            createdTimestamp: SIGNING_STARTED_AT,
            outputs: [{ address: POOL_ADDRESS, amount: halfEth }],
        });
        expect(state?.accountKey).toBe(account.key);
    });

    it('reviews a Solana stake at the amount the device shows, with the rent in both rows', () => {
        // The output is the stake with the rent of its new stake account, the fee carries the rent
        // too, and the level counts what leaves the balance: the rent once.
        const solAccount = mockWalletAccount({ symbol: asNetworkSymbol('sol') });
        const stakeWithRent = stakingAmountSchema.parse('1002282880');
        const feeWithRent = stakingAmountSchema.parse('2325380');
        const step = signingStep({
            id: 'stake',
            kind: 'stake',
            composed: mockComposedStakingStep({
                feeLevels: mockStakingFeeLevels({
                    normal: mockStakingFinalFeeLevel({
                        fee: feeWithRent,
                        totalSpent: stakingAmountSchema.parse('1002325380'),
                    }),
                }),
                outputs: [{ address: solAccount.descriptor, amount: stakeWithRent }],
            }),
        });

        const state = toStakingTxReviewState({
            review: reviewOf(step, 'stake'),
            account: solAccount,
        });

        expect(state?.precomposedTx).toMatchObject({
            fee: feeWithRent,
            totalSpent: '1004608260',
        });
        expect(state?.precomposedForm.cryptoInput).toBe('1.00228288');
    });

    it('builds the stake form the review reads its labels, outputs and analytics from', () => {
        const state = toStakingTxReviewState({ review: reviewOf(signingStep()), account });

        expect(state?.precomposedForm).toEqual({
            stakeType: 'unstake',
            cryptoInput: '0.5',
            fiatInput: '',
            outputs: [{ ...DEFAULT_PAYMENT, address: POOL_ADDRESS, amount: '0.5' }],
            options: ['broadcast'],
            selectedFee: 'normal',
            feePerUnit: '',
            feeLimit: '',
            isCoinControlEnabled: false,
            hasCoinControlBeenOpened: false,
            selectedUtxos: [],
        });
    });

    it.each<[StakingOperation, StakeType]>([
        ['stake', 'stake'],
        ['unstake', 'unstake'],
        ['withdraw', 'claim'],
        ['claim', 'claim'],
        ['vote', 'change-delegate'],
        ['redelegate', 'change-delegate'],
    ])('names a %s as the stake type %s', (operation, stakeType) => {
        const state = toStakingTxReviewState({
            review: reviewOf(signingStep(), operation),
            account,
        });

        expect(state?.precomposedForm.stakeType).toBe(stakeType);
    });

    it('shows the level the step is signed at', () => {
        const highFee = stakingAmountSchema.parse('660000000000000');
        const step = signingStep({
            feeLevel: 'high',
            composed: {
                ...unstakeComposed,
                feeLevels: mockStakingFeeLevels({
                    high: mockStakingFinalFeeLevel({ fee: highFee, totalSpent: highFee }),
                }),
            },
        });

        const state = toStakingTxReviewState({ review: reviewOf(step), account });

        expect(state?.precomposedTx).toMatchObject({
            fee: highFee,
            totalSpent: '500660000000000000',
        });
        expect(state?.precomposedForm.selectedFee).toBe('high');
    });

    it('has no signed transaction while the step is signing', () => {
        const state = toStakingTxReviewState({ review: reviewOf(signingStep()), account });

        expect(state?.serializedTx).toBeUndefined();
    });

    it('carries the signed transaction of a signed step', () => {
        const signed = mockSignedStakingStep();
        const step: StakingReviewStep = { ...signingStep(), status: 'signed', signed };

        const state = toStakingTxReviewState({ review: reviewOf(step), account });

        expect(state?.serializedTx).toEqual({ tx: signed.serializedTx, symbol: account.symbol });
    });

    it('marks a step reviewed on the device alone', () => {
        const step = signingStep({ review: 'device-only' });

        const state = toStakingTxReviewState({ review: reviewOf(step), account });

        expect(state?.precomposedTx.isDeviceReviewOnly).toBe(true);
    });

    it('leaves the device-only mark off a step the app reviews too', () => {
        const state = toStakingTxReviewState({ review: reviewOf(signingStep()), account });

        expect(state?.precomposedTx.isDeviceReviewOnly).toBeUndefined();
    });

    it('has nothing to review at a level that did not compose', () => {
        const step = signingStep({
            composed: {
                ...unstakeComposed,
                feeLevels: mockStakingFeeLevels({ normal: mockStakingErrorFeeLevel() }),
            },
        });

        expect(toStakingTxReviewState({ review: reviewOf(step), account })).toBeNull();
    });
});
