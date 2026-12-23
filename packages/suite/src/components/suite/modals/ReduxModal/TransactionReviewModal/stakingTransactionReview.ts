import {
    type StakingReview,
    formatStakingAmount,
    toPrecomposedLevels,
} from '@suite-common/earn-staking';
import { type StakingOperation } from '@suite-common/earn-staking-common';
import { DEFAULT_PAYMENT } from '@suite-common/wallet-constants';
import { type SerializedTx } from '@suite-common/wallet-core';
import {
    type Account,
    type AccountKey,
    type StakeFormState,
    type StakeType,
} from '@suite-common/wallet-types';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

export type StakingTxReviewState = {
    precomposedTx: PrecomposedTransactionFinal;
    precomposedForm: StakeFormState;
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

export const toStakingTxReviewState = ({
    review: { session, step },
    account,
}: ToStakingTxReviewStateParams): StakingTxReviewState | null => {
    const level = toPrecomposedLevels(step.composed)[step.feeLevel];

    if (level?.type !== 'final') return null;

    const [output] = step.composed.outputs;
    const amount =
        output === undefined
            ? ''
            : formatStakingAmount({ amount: output.amount, networkSymbol: account.symbol });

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
        precomposedForm: {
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
        },
        serializedTx:
            step.status === 'signing'
                ? undefined
                : { tx: step.signed.serializedTx, symbol: account.symbol },
        accountKey: session.accountKey,
    };
};
