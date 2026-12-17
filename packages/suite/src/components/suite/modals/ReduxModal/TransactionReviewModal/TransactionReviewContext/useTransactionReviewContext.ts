import { useContext } from 'react';

import { TransactionReviewContext } from './TransactionReviewContext';

export const useTransactionReviewContext = () => {
    const context = useContext(TransactionReviewContext);
    if (!context) {
        throw new Error('useTransactionReviewContext must be used within TransactionReviewContext');
    }

    return context;
};

/** What is being signed: its account, flow, rows, summary and fee. */
export const useTransactionReviewSubject = () => useTransactionReviewContext().subject;

/** What kind of transaction is in review: its flow, staking, an RBF, a trade. */
export const useTransactionReviewFlow = () => useTransactionReviewSubject().flow;
