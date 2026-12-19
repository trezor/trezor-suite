import {
    type SendRootState,
    type SendState,
    type StakeSliceRootState,
    type StakeState,
    type TronStakeRootState,
    type TronStakeTxReviewState,
    type YieldRootState,
    type YieldTxReviewState,
    selectIsYieldTransactionInReview,
    selectSend,
    selectStake,
    selectTronStakeTxReview,
    selectYieldTxReview,
} from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

/**
 * The flow whose transaction is in review, with that flow's state. Keyed by the source, so a state
 * can only travel with its own flow.
 */
export type TransactionReview =
    | { source: 'tronStake'; txInfoState: TronStakeTxReviewState }
    | { source: 'yield'; txInfoState: YieldTxReviewState }
    | { source: 'send'; txInfoState: SendState }
    | { source: 'stake'; txInfoState: StakeState };

export type TransactionReviewSource = TransactionReview['source'];

export type TransactionReviewRootState = SendRootState &
    StakeSliceRootState &
    YieldRootState &
    TronStakeRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<TransactionReviewRootState>();

/**
 * Several flows can hold a composed transaction at once (a stake left after a signing timeout, a
 * send form draft), so the review goes to the first of them in this order.
 */
export const selectTransactionReview = createMemoizedSelector(
    [selectTronStakeTxReview, selectYieldTxReview, selectSend, selectStake],
    (tronStakeTxReview, yieldTxReview, send, stake): TransactionReview => {
        if (tronStakeTxReview.precomposedTx) {
            return { source: 'tronStake', txInfoState: tronStakeTxReview };
        }
        if (yieldTxReview.precomposedTx) {
            return { source: 'yield', txInfoState: yieldTxReview };
        }
        if (send.precomposedTx) {
            return { source: 'send', txInfoState: send };
        }

        return { source: 'stake', txInfoState: stake };
    },
);

/** The kind of transaction the review reports to analytics. */
export const selectTransactionReviewTxType = (
    state: YieldRootState,
    reviewSource: TransactionReviewSource,
    precomposedForm: FormState,
) => {
    if (precomposedForm.txType) {
        return precomposedForm.txType;
    }

    if (reviewSource === 'stake' || reviewSource === 'tronStake') {
        return 'stake';
    }

    if (precomposedForm.trading?.activeSection) {
        return 'trade';
    }

    if (selectIsYieldTransactionInReview(state)) {
        return 'yield';
    }

    return undefined;
};
