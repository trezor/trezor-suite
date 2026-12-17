import { sendFormActions } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useTradingSellTradeActions } from '#src/hooks/wallet/trading/useTradingSellTradeActions';

import { TransactionReviewSendBody } from './TransactionReviewSource/TransactionReviewSendBody';
import { type TransactionReviewSourceProps } from './TransactionReviewSource/TransactionReviewSourceProps';

export const TransactionReviewModalSell = ({
    decision,
    children,
}: TransactionReviewSourceProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { sendTransaction } = useTradingSellTradeActions();

    const handleTryAgainSignTx = async () => {
        dispatch(sendFormActions.discardTransaction());
        await sendTransaction();
    };

    return (
        <TransactionReviewSendBody decision={decision} tryAgainSignTx={handleTryAgainSignTx}>
            {children}
        </TransactionReviewSendBody>
    );
};
