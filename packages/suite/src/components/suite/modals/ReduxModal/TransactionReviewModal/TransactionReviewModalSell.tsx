import { sendFormActions } from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useTradingSellTradeActions } from '#src/hooks/wallet/trading/useTradingSellTradeActions';

import { TransactionReviewModalBody } from './TransactionReviewModalBody';
import { type TransactionReviewModalProps } from './TransactionReviewModalProps';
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
            isRbfConfirmedError={isRbfConfirmedError}
            precomposedForm={precomposedForm}
        />
    );
};
