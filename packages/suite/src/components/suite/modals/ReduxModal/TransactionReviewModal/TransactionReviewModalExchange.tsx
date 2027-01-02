import { useState } from 'react';
import { useSelector } from 'react-redux';

import {
    type ExchangeIssue,
    hasExpiringProviderTransaction,
    selectTradingExchangeSelectedQuote,
} from '@suite-common/trading';
import { type FormState } from '@suite-common/wallet-types';

import { useTradingExchangeTradeActions } from '#src/hooks/wallet/trading/useTradingExchangeTradeActions';

import { TransactionReviewModalBody } from './TransactionReviewModalBody';
import { type TransactionReviewModalProps } from './TransactionReviewModalProps';
import { TransactionReviewModalRefreshedQuoteGate } from './TransactionReviewModalRefreshedQuoteGate';
import { useRetryTrade } from './useRetryTrade';
import { type TransactionReview } from './utils';

type TransactionReviewModalExchangeProps = {
    review: TransactionReview;
    isRbfConfirmedError: boolean;
    cancelSignTx: () => void;
    precomposedForm?: FormState;
} & Pick<TransactionReviewModalProps, 'decision'>;

export const TransactionReviewModalExchange = ({
    decision,
    review,
    cancelSignTx,
    isRbfConfirmedError,
    precomposedForm,
}: TransactionReviewModalExchangeProps) => {
    const { retryTrade, closeRetry, isCurrentRetry } = useRetryTrade();
    const { account, refreshTradeForSigning, isCurrentTrade, sendTransaction } =
        useTradingExchangeTradeActions();
    const selectedQuote = useSelector(selectTradingExchangeSelectedQuote);
    const [pendingQuote, setPendingQuote] = useState<{
        retryId: string;
        isCurrent: () => boolean;
    }>();

    const isExpiringProviderTransaction = hasExpiringProviderTransaction(
        selectedQuote,
        account?.networkType,
    );

    if (!precomposedForm) {
        return null;
    }

    const handleTryAgainSignTx = async (retryId?: string) => {
        if (!retryId) return;

        if (!isExpiringProviderTransaction) {
            await retryTrade(retryId, sendTransaction);

            return;
        }

        const quote = await refreshTradeForSigning(retryId);
        if (!isCurrentRetry(retryId)) return;
        if (!quote || !isCurrentTrade(retryId, quote)) {
            closeRetry(retryId);

            return;
        }

        setPendingQuote({ retryId, isCurrent: () => isCurrentTrade(retryId, quote) });
    };

    const handleRefreshedQuoteSettled = (issue: ExchangeIssue | null) => {
        if (!pendingQuote) return;

        setPendingQuote(undefined);
        if (issue || !pendingQuote.isCurrent()) {
            closeRetry(pendingQuote.retryId);

            return;
        }

        retryTrade(pendingQuote.retryId, sendTransaction);
    };

    return (
        <>
            {pendingQuote && (
                <TransactionReviewModalRefreshedQuoteGate
                    account={account}
                    onSettled={handleRefreshedQuoteSettled}
                />
            )}
            <TransactionReviewModalBody
                decision={decision}
                review={review}
                tryAgainSignTx={handleTryAgainSignTx}
                cancelSignTx={cancelSignTx}
                isRbfConfirmedError={isRbfConfirmedError}
                precomposedForm={precomposedForm}
            />
        </>
    );
};
