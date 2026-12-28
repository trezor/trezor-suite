import { useRef } from 'react';
import { useSelector } from 'react-redux';

import { copyToClipboardWithToast } from '@suite/address';
import {
    type TransactionCreatedEventAction,
    events,
    injectDesktopAnalytics,
} from '@suite/analytics';
import { type ExtendedMessageDescriptor, Translation } from '@suite/intl';
import { getTransactionCreatedEventPayload } from '@suite-common/analytics';
import { selectConnectPopupCall } from '@suite-common/connect-popup';
import { type NetworkType } from '@suite-common/wallet-config';
import { type YieldRootState } from '@suite-common/wallet-core';
import {
    type Account,
    type FormState,
    type TransactionReviewOutput,
} from '@suite-common/wallet-types';
import { isRbfCancelTransaction, isRbfTransaction } from '@suite-common/wallet-utils';
import { Modal } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { downloadTextFile } from '@trezor/dom-utils';
import { type RbfTransactionType } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';
import { type Deferred } from '@trezor/utils';

import { type TransactionReview, hasTxValidityExpired, selectTxType } from '../utils';

const NETWORKS_WITH_SENDING_STATE: readonly NetworkType[] = ['solana', 'stellar', 'tron'];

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
    const sentTxRef = useRef<string | null>(null);

    const { networkType } = account;
    const { options } = precomposedForm;

    const isBroadcastEnabled = options.includes('broadcast');
    const txType = useSelector((state: YieldRootState) =>
        selectTxType(state, review.source, precomposedForm),
    );

    const isCancelRbfAction = precomposedTx ? isRbfCancelTransaction(precomposedTx) : false;

    const hasTxDeadlineExpired = shouldCheckTxTimeValidity && hasTxValidityExpired(deadline);
    const isSignatureHeld =
        review.source === 'staking' && review.txInfoState.isSignatureHeld === true;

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
        if (review.source === 'staking' || NETWORKS_WITH_SENDING_STATE.includes(networkType)) {
            onSend(true);
        }

        if (decision) {
            decision.resolve(true);

            if (serializedTx?.tx === sentTxRef.current) return;

            sentTxRef.current = serializedTx?.tx ?? null;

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

        await dispatch(copyToClipboardWithToast(serializedTx.tx));
        reportTransactionCreatedEvent('copied');
    };

    const handleDownload = () => {
        if (!serializedTx) return;

        downloadTextFile(serializedTx.tx, 'signed-transaction.txt');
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
                isDisabled={!serializedTx || hasTxDeadlineExpired || isSignatureHeld}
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
