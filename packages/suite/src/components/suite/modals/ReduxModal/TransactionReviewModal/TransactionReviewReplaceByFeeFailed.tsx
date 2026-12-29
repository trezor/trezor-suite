import { Translation } from '@suite/intl';
import { isRbfTransaction } from '@suite-common/wallet-utils';
import { Modal } from '@trezor/components';

import { useTransactionReviewContext } from './TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewModalFrame } from './TransactionReviewModalFrame';
import { TransactionReviewOutputList } from './TransactionReviewOutputList/TransactionReviewOutputList';
import { ReplaceByFeeFailedOriginalTxConfirmed } from '../UserContextModal/TxDetailModal/ReplaceByFeeFailedOriginalTxConfirmed';

/**
 * Shown in place of the review when the transaction it was replacing got confirmed meanwhile, so
 * there is nothing left to sign.
 */
export const TransactionReviewReplaceByFeeFailed = () => {
    const { account, precomposedTx, onCancel } = useTransactionReviewContext();

    return (
        <TransactionReviewModalFrame
            footer={
                <Modal.Button intent="neutral" priority="secondary" onClick={onCancel}>
                    <Translation id="TR_CLOSE" />
                </Modal.Button>
            }
        >
            {isRbfTransaction(precomposedTx) ? (
                <ReplaceByFeeFailedOriginalTxConfirmed
                    type={precomposedTx.rbfType}
                    networkType={account.networkType}
                />
            ) : (
                <TransactionReviewOutputList />
            )}
        </TransactionReviewModalFrame>
    );
};
