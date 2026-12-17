import { selectConnectPopupCall } from '@suite-common/connect-popup';
import { useTransactionReviewSubject } from '@suite-common/transaction-review';
import { selectAccountByKey } from '@suite-common/wallet-core';
import TrezorConnect from '@trezor/connect';

import { useSelector } from '#src/hooks/suite/useSelector';

import { type TransactionReviewSourceProps } from './TransactionReviewSourceProps';
import { TransactionReviewModalBody } from '../TransactionReviewModalBody';

/**
 * A transaction an app asks to sign through Connect. No form composed it: the call holds the
 * transaction as Connect described it, and gets the signature back itself.
 */
export const TransactionReviewConnect = ({ decision, children }: TransactionReviewSourceProps) => {
    const call = useSelector(selectConnectPopupCall);
    const { selectedAccountKey, transactionReview } = call?.state === 'ongoing' ? call : {};
    const account = useSelector(state => selectAccountByKey(state, selectedAccountKey));

    const subject = useTransactionReviewSubject({
        account: account ?? undefined,
        precomposedTx: transactionReview?.precomposedTx,
        precomposedForm: transactionReview && {
            transactionData: transactionReview.transactionData,
        },
        ethereumNonce: transactionReview?.ethereumNonce,
        afterSigning: 'return',
    });

    return (
        <TransactionReviewModalBody
            decision={decision}
            subject={subject}
            serializedTx={undefined}
            // The call signs the transaction itself; interrupting it on the device ends the call.
            cancelSignTx={() => TrezorConnect.cancel({ reason: 'tx-cancelled' })}
        >
            {children}
        </TransactionReviewModalBody>
    );
};
