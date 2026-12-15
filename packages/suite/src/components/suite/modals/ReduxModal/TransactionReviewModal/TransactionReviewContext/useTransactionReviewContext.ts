import { useContext } from 'react';

import {
    getTransactionReviewFlow,
    getTransactionReviewTotal,
} from '@suite-common/transaction-review';

import { TransactionReviewContext } from './TransactionReviewContext';

export const useTransactionReviewContext = () => {
    const context = useContext(TransactionReviewContext);
    if (!context) {
        throw new Error('useTransactionReviewContext must be used within TransactionReviewContext');
    }

    return context;
};

/** What kind of transaction is in review: staking, a contract call's purpose, an RBF, a trade. */
export const useTransactionReviewFlow = () =>
    getTransactionReviewFlow(useTransactionReviewContext());

/** The summary the review ends with, when the device shows one. */
export const useTransactionReviewTotal = () =>
    getTransactionReviewTotal(useTransactionReviewContext());
