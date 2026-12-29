import { type ReactNode } from 'react';

import { type TransactionReview } from '@suite-common/transaction-review';
import { sendFormActions } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useTradingSellTradeActions } from '#src/hooks/wallet/trading/useTradingSellTradeActions';

import { TransactionReviewModalBody } from './TransactionReviewModalBody';
import { type TransactionReviewModalProps } from './TransactionReviewModalProps';

type TransactionReviewModalSellProps = {
    review: TransactionReview;
    cancelSignTx: () => void;
    children: ReactNode;
} & Pick<TransactionReviewModalProps, 'decision'>;

export const TransactionReviewModalSell = ({
    decision,
    review,
    cancelSignTx,
    children,
}: TransactionReviewModalSellProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { sendTransaction } = useTradingSellTradeActions();

    const handleTryAgainSignTx = async () => {
        dispatch(sendFormActions.discardTransaction());
        await sendTransaction();
    };

    return (
        <TransactionReviewModalBody
            decision={decision}
            review={review}
            tryAgainSignTx={handleTryAgainSignTx}
            cancelSignTx={cancelSignTx}
        >
            {children}
        </TransactionReviewModalBody>
    );
};
