import { isDeviceReviewOnlyTransaction, isRbfTransaction } from '@suite-common/wallet-utils';

import { ReplaceByFeeFailedOriginalTxConfirmed } from '../../UserContextModal/TxDetailModal/ReplaceByFeeFailedOriginalTxConfirmed';
import { useTransactionReviewContext } from '../TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewDetails } from '../TransactionReviewDetails';
import { TransactionReviewOutputList } from './TransactionReviewOutputList';
import { TransactionReviewFollowDevice } from '../TransactionReviewFollowDevice';

type TransactionReviewModalContentProps = {
    areDetailsVisible: boolean;
};

/** What the review shows in place of its rows, when it has something else to say. */
export const TransactionReviewModalContent = ({
    areDetailsVisible,
}: TransactionReviewModalContentProps) => {
    const { account, precomposedTx, serializedTx, isRbfConfirmedError } =
        useTransactionReviewContext();

    if (areDetailsVisible) {
        return <TransactionReviewDetails tx={precomposedTx} txHash={serializedTx?.tx} />;
    }

    if (isDeviceReviewOnlyTransaction(precomposedTx)) {
        return <TransactionReviewFollowDevice isSigned={!!serializedTx} />;
    }

    if (isRbfConfirmedError && isRbfTransaction(precomposedTx)) {
        return (
            <ReplaceByFeeFailedOriginalTxConfirmed
                type={precomposedTx.rbfType}
                networkType={account.networkType}
            />
        );
    }

    return <TransactionReviewOutputList />;
};
