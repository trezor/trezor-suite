import { useSelector } from 'react-redux';

import { selectRouteName } from '@suite/router';
import { getStakeType, isRbfCancelTransaction } from '@suite-common/wallet-utils';

import { getTransactionReviewModalActionTranslation } from '#src/utils/suite/transactionReview';

import {
    useTransactionReviewContext,
    useTransactionReviewFlow,
} from './TransactionReviewContext/useTransactionReviewContext';

/** What the review calls its action, in the modal's heading and on its confirming button. */
export const useTransactionReviewActionTranslation = (source: 'heading' | 'button') => {
    const { account, precomposedTx, precomposedForm, isSending } = useTransactionReviewContext();
    const { isRbfAction } = useTransactionReviewFlow();
    const routeName = useSelector(selectRouteName);

    return getTransactionReviewModalActionTranslation({
        symbol: account.symbol,
        stakeType: getStakeType(precomposedForm),
        precomposedForm,
        approvalToken: precomposedTx.token,
        routeName,
        isBumpFeeRbfAction: isRbfAction,
        isCancelRbfAction: isRbfCancelTransaction(precomposedTx),
        isSending,
        source,
    });
};
