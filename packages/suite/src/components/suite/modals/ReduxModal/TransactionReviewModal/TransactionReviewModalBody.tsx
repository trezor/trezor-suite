import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import { selectAccountIncludingChosenInTrading } from '@suite/account';
import { events, injectDesktopAnalytics, redactRouterUrl } from '@suite/analytics';
import { closeModal, preserveModalOnTxTimeout } from '@suite/modal';
import { selectRouterUrl } from '@suite/router';
import { selectSelectedDevice } from '@suite-common/device';
import { useYieldVaultName } from '@suite-common/earn-stablecoin';
import { selectTradingExchangeSelectedQuoteSwapSlippage } from '@suite-common/trading';
import { selectYieldTxReview } from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';
import {
    constructTransactionReviewOutputsOptional,
    getDecreaseOutputId,
} from '@suite-common/wallet-utils';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { type Deferred } from '@trezor/utils';

import { TransactionReviewModalBodyInner } from './TransactionReviewModalBodyInner';
import { useTransactionReviewDeadline } from './useTransactionReviewDeadline';
import { type TxInfoState, isStakeState } from './utils';
import { ConfirmActionModal } from '../DeviceContextModal/ConfirmActionModal';
import { ExpiredTxValidityModal } from '../UserContextModal/TxDetailModal/ExpiredTxValidityModal';

export type TransactionReviewRetry = {
    cancelPendingSignature: () => void;
    resetExpiredReview: () => void;
};

export type TransactionReviewModalBodyProps = {
    decision: Deferred<boolean, string | number | undefined> | undefined;
    txInfoState: TxInfoState;
    tryAgainSignTx: () => void;
    retryStakingTx?: (retry: TransactionReviewRetry) => void;
    cancelSignTx: () => void;
    isRbfConfirmedError?: boolean;
    precomposedForm?: FormState;
};

export const TransactionReviewModalBody = ({
    decision,
    txInfoState,
    tryAgainSignTx,
    retryStakingTx,
    cancelSignTx,
    precomposedForm,
    isRbfConfirmedError,
}: TransactionReviewModalBodyProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const account = useSelector(selectAccountIncludingChosenInTrading);
    const device = useSelector(selectSelectedDevice);
    const yieldTxReview = useSelector(selectYieldTxReview);
    const swapSlippage = useSelector(selectTradingExchangeSelectedQuoteSwapSlippage);

    const isYield = Boolean(yieldTxReview);
    const vaultName = useYieldVaultName({ enabled: isYield, account, precomposedForm });
    const availableRewards = isYield ? yieldTxReview.availableRewards : undefined;
    const [isSending, setIsSending] = useState(false);
    const { precomposedTx, serializedTx } = txInfoState;
    const [hasTxReviewExpired, setHasTxReviewExpired] = useState(false);
    const prevSerializedTxRef = useRef(serializedTx);
    const cancelledAttempt = useRef<{ deadline: number; transaction: typeof precomposedTx }>(
        undefined,
    );

    const url = useSelector(selectRouterUrl);

    // If the push fails (e.g. ExpiredTxValidity), clearSignedTransactionData clears serializedTx
    // while isSending remains true, blocking the expired-state "Try again" button.
    // Reset isSending so the expired UI can appear.
    useEffect(() => {
        if (prevSerializedTxRef.current && !serializedTx && isSending) {
            setIsSending(false);
        }
        prevSerializedTxRef.current = serializedTx;
    }, [isSending, serializedTx]);

    const { deadline, shouldCheckTxTimeValidity } = useTransactionReviewDeadline({
        account,
        txInfoState,
        precomposedForm,
    });

    const isStakingRetry = !!retryStakingTx;
    const cancelSignatureForDeadline = useCallback(() => {
        if (
            isStakingRetry &&
            cancelledAttempt.current?.deadline === deadline &&
            cancelledAttempt.current.transaction === precomposedTx
        ) {
            return;
        }

        if (isStakingRetry) cancelledAttempt.current = { deadline, transaction: precomposedTx };
        dispatch(preserveModalOnTxTimeout());
        TrezorConnect.cancel({ reason: 'tx-timeout' });
    }, [deadline, dispatch, isStakingRetry, precomposedTx]);

    useEffect(() => {
        if (!shouldCheckTxTimeValidity) {
            return;
        }

        const now = Date.now();
        const timeLeft = Math.max(deadline - now, 0);
        let mounted = true;

        const timeoutId = setTimeout(() => {
            if (mounted && !isSending) {
                setHasTxReviewExpired(true);
                cancelSignatureForDeadline();
            }
        }, timeLeft);

        return () => {
            mounted = false;
            clearTimeout(timeoutId);
        };
    }, [cancelSignatureForDeadline, deadline, isSending, shouldCheckTxTimeValidity]);

    const decreaseOutputId = getDecreaseOutputId(precomposedTx, precomposedForm);

    const outputs = constructTransactionReviewOutputsOptional({
        account,
        decreaseOutputId,
        device,
        availableRewards,
        precomposedForm,
        precomposedTx,
        vaultName,
        swapSlippage,
    });

    const handleTryAgain = useCallback(
        (cancel: boolean) => {
            const cancelPendingSignature = () => {
                if (cancel && !serializedTx && !isSending) cancelSignatureForDeadline();
            };
            const resetExpiredReview = () => setHasTxReviewExpired(false);

            if (retryStakingTx) {
                retryStakingTx({ cancelPendingSignature, resetExpiredReview });
            } else {
                cancelPendingSignature();
                resetExpiredReview();
                tryAgainSignTx();
            }
            analytics.report({
                type: events.transactionTimeoutRetryEvent.name,
                payload: { url: redactRouterUrl(url) },
            });
        },
        [
            analytics,
            cancelSignatureForDeadline,
            isSending,
            retryStakingTx,
            serializedTx,
            tryAgainSignTx,
            url,
        ],
    );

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
        (account.networkType === 'cardano' && isStakeState(txInfoState))
    ) {
        // TODO: special case for Connect Popup
        return <ConfirmActionModal device={device} />;
    }

    if (shouldCheckTxTimeValidity && hasTxReviewExpired && !isSending) {
        return <ExpiredTxValidityModal onTryAgain={handleTryAgain} onCancel={onCancel} />;
    }

    return (
        <TransactionReviewModalBodyInner
            account={account}
            outputs={outputs}
            decision={decision}
            txInfoState={txInfoState}
            cancelSignTx={cancelSignTx}
            precomposedForm={precomposedForm}
            vaultName={vaultName}
            availableRewards={availableRewards}
            precomposedTx={precomposedTx}
            isSending={isSending}
            setIsSending={setIsSending}
            handleTryAgain={handleTryAgain}
            hasTxReviewExpired={hasTxReviewExpired}
            deadline={deadline}
            shouldCheckTxTimeValidity={shouldCheckTxTimeValidity}
            isRbfConfirmedError={isRbfConfirmedError}
        />
    );
};
