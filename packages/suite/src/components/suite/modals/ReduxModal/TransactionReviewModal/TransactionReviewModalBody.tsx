import { useState } from 'react';
import { useSelector } from 'react-redux';

import { selectAccountIncludingChosenInTrading } from '@suite/account';
import { closeModal } from '@suite/modal';
import { selectSelectedDevice } from '@suite-common/device';
import {
    TokenMetadataProvider,
    transactionReviewOutputsToTokenMetadataSources,
} from '@suite-common/token';
import {
    type TransactionReview,
    useTransactionReviewDeadline,
    useTransactionReviewOutputs,
    useTransactionReviewProgress,
} from '@suite-common/transaction-review';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { type Deferred } from '@trezor/utils';

import { TransactionReviewContext } from './TransactionReviewContext/TransactionReviewContext';
import { TransactionReviewModalLayout } from './TransactionReviewModalLayout';
import { useTransactionReviewExpiry } from './useTransactionReviewExpiry';
import { ConfirmActionModal } from '../DeviceContextModal/ConfirmActionModal';
import { ExpiredTxValidityModal } from '../UserContextModal/TxDetailModal/ExpiredTxValidityModal';

export type TransactionReviewModalBodyProps = {
    decision: Deferred<boolean, string | number | undefined> | undefined;
    review: TransactionReview;
    tryAgainSignTx: () => void;
    cancelSignTx: () => void;
    isRbfConfirmedError?: boolean;
};

/** Gathers the state of the review and provides it to everything the modal renders. */
export const TransactionReviewModalBody = ({
    decision,
    review,
    tryAgainSignTx,
    cancelSignTx,
    isRbfConfirmedError = false,
}: TransactionReviewModalBodyProps) => {
    const { precomposedTx, precomposedForm, serializedTx } = review.txInfoState;

    const account = useSelector(selectAccountIncludingChosenInTrading);
    const device = useSelector(selectSelectedDevice);
    const [isSending, setIsSending] = useState(false);
    const { dispatch } = useServices(injectDispatch);

    const outputs = useTransactionReviewOutputs({ account, precomposedTx, precomposedForm });
    const progress = useTransactionReviewProgress({
        networkSymbol: account?.symbol,
        networkType: account?.networkType,
        outputs,
        precomposedTx,
        precomposedForm,
    });
    const { deadline, shouldCheckTxTimeValidity } = useTransactionReviewDeadline({
        networkType: account?.networkType,
        precomposedTx,
        precomposedForm,
    });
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
    if (
        !account ||
        !precomposedTx ||
        !precomposedForm ||
        (account.networkType === 'cardano' && review.source === 'stake')
    ) {
        // TODO: special case for Connect Popup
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
                account.symbol,
                outputs,
                precomposedTx.token,
            )}
        >
            <TransactionReviewContext.Provider
                value={{
                    ...progress,
                    review,
                    account,
                    device,
                    precomposedTx,
                    precomposedForm,
                    serializedTx,
                    outputs,
                    deadline,
                    shouldCheckTxTimeValidity,
                    hasTxReviewExpired,
                    isSending,
                    isRbfConfirmedError,
                    decision,
                    setIsSending,
                    onTryAgain: handleTryAgain,
                    onCancel,
                }}
            >
                <TransactionReviewModalLayout />
            </TransactionReviewContext.Provider>
        </TokenMetadataProvider>
    );
};
