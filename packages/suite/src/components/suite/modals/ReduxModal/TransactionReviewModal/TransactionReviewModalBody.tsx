import { type ReactNode, useState } from 'react';
import { useSelector } from 'react-redux';

import { type TransactionCreatedEventAction } from '@suite/analytics';
import { closeModal } from '@suite/modal';
import { selectSelectedDevice } from '@suite-common/device';
import {
    TokenMetadataProvider,
    transactionReviewOutputsToTokenMetadataSources,
} from '@suite-common/token';
import {
    type TransactionReviewSubject,
    useTransactionReviewDeadline,
    useTransactionReviewProgress,
} from '@suite-common/transaction-review';
import { type SerializedTx } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { type Deferred } from '@trezor/utils';

import { TransactionReviewContext } from './TransactionReviewContext/TransactionReviewContext';
import { useTransactionReviewExpiry } from './useTransactionReviewExpiry';
import { ConfirmActionModal } from '../DeviceContextModal/ConfirmActionModal';
import { ExpiredTxValidityModal } from '../UserContextModal/TxDetailModal/ExpiredTxValidityModal';

export type TransactionReviewModalBodyProps = {
    decision: Deferred<boolean, string | number | undefined> | undefined;
    /** What is being signed, once its source can describe it. */
    subject: TransactionReviewSubject | undefined;
    serializedTx: SerializedTx | undefined;
    /** Signs the transaction again after its validity ran out, where the source can. */
    tryAgainSignTx?: () => void;
    cancelSignTx: () => void;
    /** Reports the transaction to analytics once it is sent, copied or downloaded. */
    reportCreated?: (action: TransactionCreatedEventAction) => void;
    /** What the modal shows of the review. */
    children: ReactNode;
};

/** Follows the device through the review of a subject and provides it to what the modal renders. */
export const TransactionReviewModalBody = ({
    decision,
    subject,
    serializedTx,
    tryAgainSignTx,
    cancelSignTx,
    reportCreated,
    children,
}: TransactionReviewModalBodyProps) => {
    const device = useSelector(selectSelectedDevice);
    const [isSending, setIsSending] = useState(false);
    const { dispatch } = useServices(injectDispatch);

    const progress = useTransactionReviewProgress(subject);
    const { deadline, shouldCheckTxTimeValidity } = useTransactionReviewDeadline(subject);
    const { hasTxReviewExpired, handleTryAgain } = useTransactionReviewExpiry({
        deadline,
        shouldCheckTxTimeValidity,
        serializedTx,
        isSending,
        setIsSending,
        tryAgainSignTx,
    });

    const onCancel = () => {
        dispatch(closeModal());

        cancelSignTx();
        decision?.resolve(false);
    };

    if (!device) return null;
    if (!subject) {
        return <ConfirmActionModal device={device} />;
    }

    if (shouldCheckTxTimeValidity && hasTxReviewExpired && !isSending) {
        return <ExpiredTxValidityModal onTryAgain={handleTryAgain} onCancel={onCancel} />;
    }

    // The review must label the tokens the signed transaction carries even when no
    // account holds them yet or their contract is cased differently from the stored one.
    return (
        <TokenMetadataProvider
            sources={transactionReviewOutputsToTokenMetadataSources(
                subject.account.symbol,
                subject.rows,
                subject.token,
            )}
        >
            <TransactionReviewContext.Provider
                value={{
                    ...progress,
                    subject,
                    device,
                    serializedTx,
                    deadline,
                    shouldCheckTxTimeValidity,
                    isSending,
                    decision,
                    setIsSending,
                    reportCreated,
                    onTryAgain: handleTryAgain,
                    onCancel,
                }}
            >
                {children}
            </TransactionReviewContext.Provider>
        </TokenMetadataProvider>
    );
};
