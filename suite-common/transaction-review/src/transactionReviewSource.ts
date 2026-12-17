import {
    type ConnectPopupStateRootState,
    selectConnectPopupCall,
} from '@suite-common/connect-popup';
import {
    type SendRootState,
    type TronStakeRootState,
    type YieldRootState,
    selectIsYieldTransactionInReview,
    selectSend,
    selectTronStakeTxReview,
    selectYieldTxReview,
} from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';

/** Where the transaction in review comes from: one of Suite's flows, or a Connect call. */
export type TransactionReviewSource = 'tronStake' | 'yield' | 'connect' | 'send' | 'stake';

export type TransactionReviewRootState = SendRootState &
    YieldRootState &
    TronStakeRootState &
    ConnectPopupStateRootState;

/**
 * Several sources can hold a transaction at once (a stake left after a signing timeout, a send
 * form draft), so the review goes to the first of them in this order. A Connect call that is
 * signing owns the device, so whatever one of Suite's forms left behind is not what it confirms.
 */
export const selectTransactionReviewSource = (
    state: TransactionReviewRootState,
): TransactionReviewSource => {
    if (selectConnectPopupCall(state)?.state === 'ongoing') return 'connect';
    if (selectTronStakeTxReview(state).precomposedTx) return 'tronStake';
    if (selectYieldTxReview(state).precomposedTx) return 'yield';
    if (selectSend(state).precomposedTx) return 'send';

    return 'stake';
};

/** The kind of transaction one of Suite's flows reports to analytics. */
export const selectTransactionReviewTxType = (
    state: YieldRootState,
    reviewSource: Exclude<TransactionReviewSource, 'connect'>,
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
