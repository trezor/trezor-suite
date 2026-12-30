import {
    type StakingOperation,
    getTronResourceOption,
    getTronVoteAllocation,
} from '@suite-common/earn-staking-common';
import { DEFAULT_PAYMENT } from '@suite-common/wallet-constants';
import type { SerializedTx } from '@suite-common/wallet-core';
import type {
    Account,
    AccountKey,
    FormState,
    StakeFormState,
    StakeType,
    TronStakingFormState,
} from '@suite-common/wallet-types';
import type { PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { toPrecomposedLevels } from '../fees/toPrecomposedLevels';
import type { StakingReview } from '../state/stakingSessionSelectors';
import { formatStakingAmount } from '../utils/formatStakingAmount';

export type StakingTxReviewState = {
    precomposedTx: PrecomposedTransactionFinal;
    /** A stake form, or for a Tron step the form its kind names, which the review renders. */
    precomposedForm: StakeFormState | FormState;
    serializedTx?: SerializedTx;
    accountKey: AccountKey;
    isSignatureHeld?: boolean;
};

const STAKE_TYPE_BY_OPERATION: Record<StakingOperation, StakeType> = {
    stake: 'stake',
    unstake: 'unstake',
    withdraw: 'claim',
    claim: 'claim',
    vote: 'change-delegate',
    redelegate: 'change-delegate',
};

type ToStakingTxReviewStateParams = {
    review: StakingReview;
    account: Account;
};

const toStakeReviewForm = ({
    review: { session, step },
    account,
}: ToStakingTxReviewStateParams): StakeFormState => {
    const [output] = step.composed.outputs;

    const amount =
        output === undefined
            ? ''
            : formatStakingAmount({ amount: output.amount, networkSymbol: account.symbol });

    return {
        stakeType: STAKE_TYPE_BY_OPERATION[session.plan.operation],
        cryptoInput: amount,
        fiatInput: '',
        outputs: [{ ...DEFAULT_PAYMENT, address: output?.address ?? '', amount }],
        options: ['broadcast'],
        selectedFee: step.feeLevel,
        feePerUnit: '',
        feeLimit: '',
        isCoinControlEnabled: false,
        hasCoinControlBeenOpened: false,
        selectedUtxos: [],
    };
};

// The vote of a stake takes its allocation as a step option, once the freeze confirmed; a vote on
// its own carries it in the plan.
const getTronStakingFormState = ({ session, step }: StakingReview): TronStakingFormState | null => {
    const options = { ...session.plan.options, ...step.stepOptions };

    switch (step.kind) {
        case 'freeze':
        case 'unstake': {
            const resource = getTronResourceOption(options);

            return resource === null ? null : { kind: step.kind, resource };
        }
        case 'vote': {
            const allocation = getTronVoteAllocation(options);

            return {
                kind: 'vote',
                votes: BigNumber.sum(0, ...allocation.map(({ votes }) => votes)).toFixed(),
                allocations: allocation.map(({ address, votes }) => ({
                    address,
                    votes: String(votes),
                })),
            };
        }
        case 'withdraw':
        case 'claim':
            return { kind: step.kind };
        case 'stake':
        case 'delegate':
        case 'deregister':
            return null;
        default:
            return exhaustive(step.kind);
    }
};

// The form the Tron review always rendered: its rows come from the kind of the step, and a stake
// type would give it the labels of the other networks.
const toTronReviewForm = (review: StakingReview): FormState | null => {
    const tronStaking = getTronStakingFormState(review);

    if (tronStaking === null) return null;

    return {
        outputs: [],
        feePerUnit: '0',
        feeLimit: '',
        options: ['broadcast'],
        tronStaking,
        isCoinControlEnabled: false,
        hasCoinControlBeenOpened: false,
        selectedUtxos: [],
    };
};

export const toStakingTxReviewState = ({
    review,
    account,
}: ToStakingTxReviewStateParams): StakingTxReviewState | null => {
    const { session, step } = review;
    const level = toPrecomposedLevels(step.composed)[step.feeLevel];

    if (level?.type !== 'final') return null;

    const precomposedForm =
        account.networkType === 'tron'
            ? toTronReviewForm(review)
            : toStakeReviewForm({ review, account });

    if (precomposedForm === null) return null;

    // The review subtracts the fee from the total to show the amount of the operation, which is
    // the outputs. A fee level counts what leaves the balance instead: the fee alone for an
    // unstake or a withdrawal, and the rent of a Solana stake once, where the device shows it both
    // in the amount and in the fee.
    const reviewedAmount = BigNumber.sum(0, ...step.composed.outputs.map(({ amount }) => amount));

    return {
        precomposedTx: {
            ...level,
            totalSpent: reviewedAmount.plus(level.fee).toFixed(),
            createdTimestamp: step.signingStartedAt,
            ...(step.review === 'device-only' ? { isDeviceReviewOnly: true } : {}),
        },
        precomposedForm,
        serializedTx:
            step.status === 'signing'
                ? undefined
                : { tx: step.signed.serializedTx, symbol: account.symbol },
        accountKey: session.accountKey,
    };
};
