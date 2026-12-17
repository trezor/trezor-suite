import { type TransactionReviewRowState } from '@suite-common/transaction-review';
import { type TransactionReviewOutput } from '@suite-common/wallet-types';

export type TransactionReviewOutputProps = {
    output: TransactionReviewOutput;
    state: TransactionReviewRowState;
};
