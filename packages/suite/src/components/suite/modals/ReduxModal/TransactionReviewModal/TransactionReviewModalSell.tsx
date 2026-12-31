import { type FormState } from '@suite-common/wallet-types';

import { useTradingSellTradeActions } from '#src/hooks/wallet/trading/useTradingSellTradeActions';

import { TransactionReviewModalBody } from './TransactionReviewModalBody';
import { type TransactionReviewModalProps } from './TransactionReviewModalProps';
import { useRetryTrade } from './useRetryTrade';
import { type TransactionReview } from './utils';

type TransactionReviewModalSellProps = {
    review: TransactionReview;
    isRbfConfirmedError: boolean;
    cancelSignTx: () => void;
    precomposedForm?: FormState;
} & Pick<TransactionReviewModalProps, 'decision'>;

export const TransactionReviewModalSell = ({
    decision,
    review,
    cancelSignTx,
    isRbfConfirmedError,
    precomposedForm,
}: TransactionReviewModalSellProps) => {
    const { retryTrade } = useRetryTrade();
    const { sendTransaction } = useTradingSellTradeActions();

    const handleTryAgainSignTx = (retryId?: string) => {
        if (retryId) retryTrade(retryId, sendTransaction);
    };

    return (
        <TransactionReviewModalBody
            decision={decision}
            review={review}
            tryAgainSignTx={handleTryAgainSignTx}
            cancelSignTx={cancelSignTx}
            isRbfConfirmedError={isRbfConfirmedError}
            precomposedForm={precomposedForm}
        />
    );
};
