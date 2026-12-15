import { isDeviceReviewOnlyTransaction } from '@suite-common/wallet-utils';

import { useTransactionReviewContext } from './TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewFollowDevice } from './TransactionReviewFollowDevice';
import { TransactionReviewModalFrame } from './TransactionReviewModalFrame';
import { TransactionReviewModalBottomContent } from './TransactionReviewOutputList/TransactionReviewModalBottomContent';
import { TransactionReviewModalConfirmOnDevice } from './TransactionReviewOutputList/TransactionReviewModalConfirmOnDevice';
import { TransactionReviewOutputList } from './TransactionReviewOutputList/TransactionReviewOutputList';

/** A transaction being signed: the device pill, the rows it confirms and the buttons to send it. */
export const TransactionReviewModalLayout = () => {
    const { precomposedTx, serializedTx } = useTransactionReviewContext();

    // Suite cannot break such a transaction down into rows and only points at the device.
    if (isDeviceReviewOnlyTransaction(precomposedTx)) {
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
