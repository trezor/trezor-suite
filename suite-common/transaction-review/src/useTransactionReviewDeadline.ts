import { useSelector } from 'react-redux';

import {
    selectTradingExchangeSelectedQuote,
    selectTradingExchangeSelectedQuoteTimestamp,
} from '@suite-common/trading';

import {
    type TransactionReviewDeadline,
    getTransactionReviewDeadline,
} from './transactionReviewDeadline';
import { type TransactionReviewSubject } from './transactionReviewSubject';

/** When the transaction in review stops being valid: its provider's quote or its network's limit. */
export const useTransactionReviewDeadline = (
    subject: TransactionReviewSubject | undefined,
): TransactionReviewDeadline => {
    const selectedQuote = useSelector(selectTradingExchangeSelectedQuote);
    const selectedQuoteTimestamp = useSelector(selectTradingExchangeSelectedQuoteTimestamp);

    return getTransactionReviewDeadline({
        networkType: subject?.account.networkType,
        createdTxTimestamp: subject?.createdTimestamp ?? 0,
        isExchange: subject?.flow.tradingSection === 'exchange',
        selectedQuote,
        selectedQuoteTimestamp,
    });
};
