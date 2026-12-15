import { useSelector } from 'react-redux';

import {
    type TransactionCreatedEventAction,
    events,
    injectDesktopAnalytics,
} from '@suite/analytics';
import { type ExtendedMessageDescriptor, Translation } from '@suite/intl';
import { getTransactionCreatedEventPayload } from '@suite-common/analytics';
import { selectConnectPopupCall } from '@suite-common/connect-popup';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    type TransactionReview,
    hasTxValidityExpired,
    selectTransactionReviewTxType,
} from '@suite-common/transaction-review';
import { type YieldRootState } from '@suite-common/wallet-core';
import {
    type Account,
    type FormState,
    type TransactionReviewOutput,
} from '@suite-common/wallet-types';
import { isRbfCancelTransaction, isRbfTransaction } from '@suite-common/wallet-utils';
import { Modal } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { copyToClipboard, download } from '@trezor/dom-utils';
import { type RbfTransactionType } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';
import { type Deferred } from '@trezor/utils';

const mapRbfTypeToReporting: Record<RbfTransactionType, TransactionCreatedEventAction> = {
    'bump-fee': 'replaced',
    cancel: 'canceled',
};

type TransactionReviewModalBottomContentProps = {
    decision: Deferred<boolean, string | number | undefined> | undefined;
    isSending: boolean;
    onSend: (send: boolean) => void;
    onCancel: () => void;
    handleTryAgain: (close: boolean) => void;
    review: TransactionReview;
    actionTranslation: ExtendedMessageDescriptor;
    hasTxReviewExpired: boolean;
    deadline: number;
    shouldCheckTxTimeValidity: boolean;
    isRbfConfirmedError?: boolean;
    account: Account;
    precomposedForm: FormState;
    outputs: TransactionReviewOutput[];
};

export const TransactionReviewModalBottomContent = ({
    decision,
    isRbfConfirmedError,
    isSending,
    onSend,
    onCancel,
    handleTryAgain,
    review,
    actionTranslation,
    hasTxReviewExpired,
    deadline,
    shouldCheckTxTimeValidity,
    account,
    precomposedForm,
    outputs,
}: TransactionReviewModalBottomContentProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const connectPopupCall = useSelector(selectConnectPopupCall);
    const { precomposedTx, serializedTx } = review.txInfoState;

    const { networkType } = account;
    const { options } = precomposedForm;

    const isBroadcastEnabled = options.includes('broadcast');
    const txType = useSelector((state: YieldRootState) =>
        selectTransactionReviewTxType(state, review.source, precomposedForm),
    );

    const isCancelRbfAction = precomposedTx ? isRbfCancelTransaction(precomposedTx) : false;

    const hasTxDeadlineExpired = shouldCheckTxTimeValidity && hasTxValidityExpired(deadline);

    const reportTransactionCreatedEvent = (action: TransactionCreatedEventAction) =>
        analytics.report({
            type: events.transactionCreatedEvent.name,
            payload: getTransactionCreatedEventPayload({
                action,
                account,
                precomposedForm,
                tokens:
                    txType === 'yield'
                        ? (precomposedTx?.token?.symbol ?? '')
                        : outputs
                              .filter((output: TransactionReviewOutput) => output.token?.symbol)
                              .map((output: TransactionReviewOutput) => output.token?.symbol)
                              .join(','),
                txType,
            }),
        });

    const handleSend = () => {
        if (networkType === 'solana' || networkType === 'stellar' || networkType === 'tron') {
            onSend(true);
        }

        if (decision) {
            decision.resolve(true);
            reportTransactionCreatedEvent(
                isRbfTransaction(precomposedTx!)
                    ? mapRbfTypeToReporting[precomposedTx.rbfType]
                    : 'sent',
            );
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

        reportTransactionCreatedEvent('copied');
    };

    const handleDownload = () => {
        if (!serializedTx) return;

        download(serializedTx.tx, 'signed-transaction.txt');
        reportTransactionCreatedEvent('downloaded');
    };

    if (isRbfConfirmedError) {
        return (
            <Modal.Button intent="neutral" priority="secondary" onClick={onCancel}>
                <Translation id="TR_CLOSE" />
            </Modal.Button>
        );
    }

    if (shouldCheckTxTimeValidity && hasTxReviewExpired && !isSending) {
        return (
            <>
                <Modal.Button onClick={() => handleTryAgain(false)}>
                    <Translation id="TR_TRY_AGAIN" />
                </Modal.Button>
                <Modal.Button intent="neutral" priority="secondary" onClick={onCancel}>
                    <Translation id="TR_CLOSE" />
                </Modal.Button>
            </>
        );
    }

    if (connectPopupCall?.state === 'ongoing') {
        return null;
    }

    if (isBroadcastEnabled) {
        return (
            <Modal.Button
                data-testid="@modal/send"
                isDisabled={!serializedTx || hasTxDeadlineExpired}
                isLoading={isSending}
                intent={isCancelRbfAction ? 'critical' : 'brand'}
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
