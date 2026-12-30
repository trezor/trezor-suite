import { type StakingReview, toStakingTxReviewState } from '@suite-common/earn-staking';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type Account, type TransactionReviewOutputState } from '@suite-common/wallet-types';
import {
    getTransactionReviewOutputs,
    getTransactionReviewSummaryOutput,
} from '@suite-native/transaction-management';

type GetStakingReviewSummaryStateParams = {
    review: StakingReview | null;
    account: Account | null;
    device: TrezorDevice | undefined;
    buttonRequestsCount: number;
};

export const getStakingReviewSummaryState = ({
    review,
    account,
    device,
    buttonRequestsCount,
}: GetStakingReviewSummaryStateParams): TransactionReviewOutputState => {
    if (review === null || account === null || device === undefined) {
        return undefined;
    }

    const txReview = toStakingTxReviewState({ review, account });

    if (txReview === null) {
        return undefined;
    }

    const { precomposedTx, precomposedForm } = txReview;
    const isTransactionAlreadySigned = review.step.status !== 'signing';

    const reviewOutputs = getTransactionReviewOutputs({
        account,
        device,
        precomposedForm,
        precomposedTx,
        buttonRequestsCount,
        isTransactionAlreadySigned,
    });

    return getTransactionReviewSummaryOutput({
        precomposedTx,
        reviewOutputs,
        isTransactionAlreadySigned,
    }).state;
};
