import { type TransactionCreatedEventAction } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { notificationsActions } from '@suite-common/toast-notifications';
import { hasTxValidityExpired } from '@suite-common/transaction-review';
import { Modal } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { copyToClipboard, download } from '@trezor/dom-utils';
import { type RbfTransactionType } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useTransactionReviewContext } from '../TransactionReviewContext/useTransactionReviewContext';
import { useTransactionReviewActionTranslation } from '../useTransactionReviewActionTranslation';

const mapRbfTypeToReporting: Record<RbfTransactionType, TransactionCreatedEventAction> = {
    'bump-fee': 'replaced',
    cancel: 'canceled',
};

/**
 * The buttons of the review: send, or copy and download when the transaction is not broadcast.
 * None when the signature goes back to the app that asked for it.
 */
export const TransactionReviewModalBottomContent = () => {
    const {
        subject,
        serializedTx,
        decision,
        deadline,
        shouldCheckTxTimeValidity,
        isSending,
        setIsSending,
        reportCreated,
    } = useTransactionReviewContext();
    const { dispatch } = useServices(injectDispatch);
    const actionTranslation = useTransactionReviewActionTranslation('button');

    const { account, flow, afterSigning } = subject;
    const { networkType } = account;

    const hasTxDeadlineExpired = shouldCheckTxTimeValidity && hasTxValidityExpired(deadline);

    const handleSend = () => {
        if (networkType === 'solana' || networkType === 'stellar' || networkType === 'tron') {
            setIsSending(true);
        }

        if (decision) {
            decision.resolve(true);
            reportCreated?.(flow.rbfType ? mapRbfTypeToReporting[flow.rbfType] : 'sent');
        }
    };

    // Both handlers guard `serializedTx` instead of asserting it: the React Compiler hoists the
    // dependencies of a memoised closure into a guard that runs on every render, above every early
    // return below, so `serializedTx!.tx` would be read while the transaction is still unsigned and
    // throw. The buttons are disabled until it exists, so neither guard is reachable in practice.
    const handleCopy = async () => {
        if (!serializedTx) return;

        const result = await copyToClipboard(serializedTx.tx);

        if (typeof result !== 'string') {
            dispatch(notificationsActions.addToast({ type: 'copy-to-clipboard' }));
        }

        reportCreated?.('copied');
    };

    const handleDownload = () => {
        if (!serializedTx) return;

        download(serializedTx.tx, 'signed-transaction.txt');
        reportCreated?.('downloaded');
    };

    if (afterSigning === 'return') {
        return null;
    }

    if (afterSigning === 'broadcast') {
        return (
            <Modal.Button
                data-testid="@modal/send"
                isDisabled={!serializedTx || hasTxDeadlineExpired}
                isLoading={isSending}
                intent={flow.rbfType === 'cancel' ? 'critical' : 'brand'}
                onClick={handleSend}
            >
                <Translation {...actionTranslation} />
            </Modal.Button>
        );
    }

    return (
        <>
            <Modal.Button
                isDisabled={!serializedTx}
                onClick={handleCopy}
                data-testid="@send/copy-raw-transaction"
            >
                <Translation id="COPY_TRANSACTION_TO_CLIPBOARD" />
            </Modal.Button>
            <Modal.Button
                intent="neutral"
                priority="secondary"
                isDisabled={!serializedTx}
                onClick={handleDownload}
            >
                <Translation id="DOWNLOAD_TRANSACTION" />
            </Modal.Button>
        </>
    );
};
