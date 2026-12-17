import { useTransactionReviewContext } from './TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewFollowDevice } from './TransactionReviewFollowDevice';
import { TransactionReviewModalFrame } from './TransactionReviewModalFrame';
import { TransactionReviewModalBottomContent } from './TransactionReviewOutputList/TransactionReviewModalBottomContent';
import { TransactionReviewModalConfirmOnDevice } from './TransactionReviewOutputList/TransactionReviewModalConfirmOnDevice';
import { TransactionReviewOutputList } from './TransactionReviewOutputList/TransactionReviewOutputList';

/** A transaction being signed: the device pill, the rows it confirms and the buttons to send it. */
export const TransactionReviewModalLayout = () => {
    const { subject, serializedTx } = useTransactionReviewContext();

    if (subject.isDeviceReviewOnly) {
        return (
            <TransactionReviewModalFrame
                pill={<TransactionReviewModalConfirmOnDevice />}
                footer={serializedTx ? <TransactionReviewModalBottomContent /> : null}
            >
                <TransactionReviewFollowDevice isSigned={!!serializedTx} />
            </TransactionReviewModalFrame>
        );
    }

    return (
        <TransactionReviewModalFrame
            pill={<TransactionReviewModalConfirmOnDevice />}
            footer={<TransactionReviewModalBottomContent />}
        >
            <TransactionReviewOutputList />
        </TransactionReviewModalFrame>
    );
};
