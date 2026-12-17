import { useTransactionReviewContext } from './TransactionReviewContext/useTransactionReviewContext';
import { getTransactionReviewModalActionTranslation } from './getTransactionReviewModalActionTranslation';

/** What the review calls its action, in the modal's heading and on its confirming button. */
export const useTransactionReviewActionTranslation = (source: 'heading' | 'button') => {
    const { subject, isSending } = useTransactionReviewContext();
    const { flow } = subject;

    return getTransactionReviewModalActionTranslation({
        symbol: subject.account.symbol,
        stakeType: flow.stakeType,
        evmTxType: flow.evmTxType,
        tradingSection: flow.tradingSection,
        tronStakingKind: flow.tronStakingKind,
        approvalToken: subject.token,
        isBumpFeeRbfAction: flow.rbfType === 'bump-fee',
        isCancelRbfAction: flow.rbfType === 'cancel',
        isSending,
        source,
    });
};
