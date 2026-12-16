import { isRbfCancelTransaction } from '@suite-common/wallet-utils';

import { getTransactionReviewModalActionTranslation } from '#src/utils/suite/transactionReview';

import {
    useTransactionReviewContext,
    useTransactionReviewFlow,
} from './TransactionReviewContext/useTransactionReviewContext';

/** What the review calls its action, in the modal's heading and on its confirming button. */
export const useTransactionReviewActionTranslation = (source: 'heading' | 'button') => {
    const { account, precomposedTx, precomposedForm, isSending } = useTransactionReviewContext();
    const { stakeType, evmTxType, isRbfAction } = useTransactionReviewFlow();

    return getTransactionReviewModalActionTranslation({
        symbol: account.symbol,
        stakeType,
        evmTxType,
        tradingSection: precomposedForm.trading?.activeSection,
        tronStakingKind: precomposedForm.tronStaking?.kind,
        approvalToken: precomposedTx.token,
        isBumpFeeRbfAction: isRbfAction,
        isCancelRbfAction: isRbfCancelTransaction(precomposedTx),
        isSending,
        source,
    });
};
