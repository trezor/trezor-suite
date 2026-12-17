import { type ReactNode } from 'react';

import { type TransactionReviewModalProps } from '../TransactionReviewModalProps';

export type TransactionReviewSourceProps = Pick<TransactionReviewModalProps, 'decision'> & {
    /** What the modal shows of the review. */
    children: ReactNode;
};
