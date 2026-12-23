import { type ExchangeTrade } from 'invity-api';

import { getProviderTransactionDeadline } from '@suite-common/trading';
import {
    type SendState,
    type StakeState,
    type TronStakeTxReviewState,
    type YieldRootState,
    type YieldTxReviewState,
    selectIsYieldTransactionInReview,
} from '@suite-common/wallet-core';
import { type Account, type FormState } from '@suite-common/wallet-types';
import { getTxValidityTimeoutInMs } from '@suite-common/wallet-utils';

import { type StakingTxReviewState } from './stakingTransactionReview';

/**
 * The flow whose transaction the review modal shows, with that flow's state, as picked in the order
 * the modal resolves it. Keyed by the source, so a state can only travel with its own flow.
 */
export type TransactionReview =
    | { source: 'tronStake'; txInfoState: TronStakeTxReviewState }
    | { source: 'yield'; txInfoState: YieldTxReviewState }
    | { source: 'send'; txInfoState: SendState }
    | { source: 'staking'; txInfoState: StakingTxReviewState }
    | { source: 'stake'; txInfoState: StakeState };

export type TransactionReviewSource = TransactionReview['source'];

export type TxInfoState = TransactionReview['txInfoState'];

type GetTransactionReviewParams = {
    tronStakeTxReview: TronStakeTxReviewState;
    yieldTxReview: YieldTxReviewState;
    send: SendState;
    stakingTxReview: StakingTxReviewState | null;
    stake: StakeState;
};

export const getTransactionReview = ({
    tronStakeTxReview,
    yieldTxReview,
    send,
    stakingTxReview,
    stake,
}: GetTransactionReviewParams): TransactionReview => {
    if (tronStakeTxReview.precomposedTx) {
        return { source: 'tronStake', txInfoState: tronStakeTxReview };
    }

    if (yieldTxReview.precomposedTx) {
        return { source: 'yield', txInfoState: yieldTxReview };
    }

    if (send.precomposedTx) {
        return { source: 'send', txInfoState: send };
    }

    if (stakingTxReview !== null) {
        return { source: 'staking', txInfoState: stakingTxReview };
    }

    return { source: 'stake', txInfoState: stake };
};

export const hasTxValidityExpired = (deadline: number) => deadline <= Date.now();

type GetTransactionReviewDeadlineParams = {
    networkType: Account['networkType'] | undefined;
    createdTxTimestamp: number;
    isExchange: boolean;
    selectedQuote: ExchangeTrade | undefined;
    selectedQuoteTimestamp: number | undefined;
};

export type TransactionReviewDeadline = {
    deadline: number;
    shouldCheckTxTimeValidity: boolean;
};

export const getTransactionReviewDeadline = ({
    networkType,
    createdTxTimestamp,
    isExchange,
    selectedQuote,
    selectedQuoteTimestamp,
}: GetTransactionReviewDeadlineParams): TransactionReviewDeadline => {
    const providerTransactionDeadline = isExchange
        ? getProviderTransactionDeadline({
              quote: selectedQuote,
              networkType,
              selectedQuoteTimestamp,
          })
        : undefined;

    if (providerTransactionDeadline !== undefined) {
        return { deadline: providerTransactionDeadline, shouldCheckTxTimeValidity: true };
    }

    const txValidityTimeoutMs = getTxValidityTimeoutInMs(networkType);

    return {
        deadline: createdTxTimestamp + txValidityTimeoutMs,
        shouldCheckTxTimeValidity: txValidityTimeoutMs > 0 && createdTxTimestamp !== 0,
    };
};

export const selectTxType = (
    state: YieldRootState,
    reviewSource: TransactionReviewSource,
    precomposedForm: FormState,
) => {
    if (precomposedForm.txType) {
        return precomposedForm.txType;
    }

    if (reviewSource === 'staking' || reviewSource === 'stake' || reviewSource === 'tronStake') {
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
