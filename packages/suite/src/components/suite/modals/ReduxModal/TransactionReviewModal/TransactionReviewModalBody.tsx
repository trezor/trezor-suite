import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import { selectAccountIncludingChosenInTrading } from '@suite/account';
import { events, injectDesktopAnalytics, redactRouterUrl } from '@suite/analytics';
import { closeModal, preserveModalOnTxTimeout } from '@suite/modal';
import { selectRouterUrl } from '@suite/router';
import { selectSelectedDevice } from '@suite-common/device';
import { useYieldVaultName } from '@suite-common/earn-stablecoin';
import {
    TokenMetadataProvider,
    transactionReviewOutputsToTokenMetadataSources,
} from '@suite-common/token';
import { selectTradingExchangeSelectedQuoteSwapSlippage } from '@suite-common/trading';
import {
    selectIsSendFormSigning,
    selectYieldTxReview,
    sendFormActions,
} from '@suite-common/wallet-core';
import { type Account, type FormState } from '@suite-common/wallet-types';
import {
    constructTransactionReviewOutputsOptional,
    getDecreaseOutputId,
} from '@suite-common/wallet-utils';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { type Deferred } from '@trezor/utils';

import { TransactionReviewModalBodyInner } from './TransactionReviewModalBodyInner';
import { useRetryTrade } from './useRetryTrade';
import { useTransactionReviewDeadline } from './useTransactionReviewDeadline';
import { type TransactionReview } from './utils';
import { ConfirmActionModal } from '../DeviceContextModal/ConfirmActionModal';
import { ExpiredTxValidityModal } from '../UserContextModal/TxDetailModal/ExpiredTxValidityModal';

export type TransactionReviewModalBodyProps = {
    decision: Deferred<boolean, string | number | undefined> | undefined;
    review: TransactionReview;
    account?: Account;
    tryAgainSignTx: (retryId?: string) => void;
    cancelSignTx: () => void;
    isRbfConfirmedError?: boolean;
    precomposedForm?: FormState;
};

export const TransactionReviewModalBody = ({
    decision,
    review,
    account: reviewAccount,
    tryAgainSignTx,
    cancelSignTx,
    precomposedForm,
    isRbfConfirmedError,
}: TransactionReviewModalBodyProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { closeRetry, isCurrentRetry } = useRetryTrade();
    const flowAccount = useSelector(selectAccountIncludingChosenInTrading);
    const account = reviewAccount ?? flowAccount;
    const device = useSelector(selectSelectedDevice);
    const yieldTxReview = useSelector(selectYieldTxReview);
    const swapSlippage = useSelector(selectTradingExchangeSelectedQuoteSwapSlippage);

    const isYield = Boolean(yieldTxReview);
    const vaultName = useYieldVaultName({ enabled: isYield, account, precomposedForm });
    const availableRewards = isYield ? yieldTxReview.availableRewards : undefined;
    const [isSending, setIsSending] = useState(false);
    const [reviewedDecision, setReviewedDecision] = useState(decision);
    const { precomposedTx, serializedTx } = review.txInfoState;
    const [hasTxReviewExpired, setHasTxReviewExpired] = useState(false);
    const attemptId = review.source === 'send' ? review.txInfoState.attemptId : undefined;
    const isRetryPending = review.source === 'send' && review.txInfoState.isRetryPending;
    const [pendingRetry, setPendingRetry] = useState<(() => void) | null>(null);
    const isSigning = useSelector(selectIsSendFormSigning) && review.source === 'send';
    const prevSerializedTxRef = useRef(serializedTx);

    // A failed push may open the review again for the same signature. The modal stays mounted
    // through it, so the new decision is what says that nothing is being sent any more.
    if (reviewedDecision !== decision) {
        setReviewedDecision(decision);
        setIsSending(false);
    }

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
        txInfoState: review.txInfoState,
        precomposedForm,
    });

    useEffect(() => {
        if (isRetryPending || !shouldCheckTxTimeValidity) {
            return;
        }

        const now = Date.now();
        const timeLeft = Math.max(deadline - now, 0);
        let mounted = true;

        const timeoutId = setTimeout(() => {
            if (mounted && !isSending) {
                setHasTxReviewExpired(true);
                dispatch(preserveModalOnTxTimeout());
                TrezorConnect.cancel({ reason: 'tx-timeout' });
            }
        }, timeLeft);

        return () => {
            mounted = false;
            clearTimeout(timeoutId);
        };
    }, [deadline, dispatch, isRetryPending, isSending, shouldCheckTxTimeValidity]);

    // The previous signing keeps the Trezor until Connect has cancelled it.
    useEffect(() => {
        if (!pendingRetry || isSigning) return;

        setPendingRetry(null);
        setHasTxReviewExpired(false);
        pendingRetry();
    }, [pendingRetry, isSigning]);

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

    const handleTryAgain = (cancel: boolean) => {
        if (isRetryPending || pendingRetry || isSending) return;

        const retryId = attemptId && crypto.randomUUID();
        if (attemptId && retryId) {
            dispatch(sendFormActions.requestRetry({ attemptId, retryId }));
            decision?.resolve(false);
        }

        if (cancel && !serializedTx) {
            dispatch(preserveModalOnTxTimeout());
            TrezorConnect.cancel({ reason: 'tx-timeout' });
        }

        setHasTxReviewExpired(false);
        // Keep the action from the click so a later render cannot substitute another trade.
        setPendingRetry(() => () => {
            if (retryId && !isCurrentRetry(retryId)) return;

            tryAgainSignTx(retryId);
        });

        analytics.report({
            type: events.transactionTimeoutRetryEvent.name,
            payload: { url: redactRouterUrl(url) },
        });
    };

    const onCancel = () => {
        dispatch(closeModal());

        cancelSignTx();
        decision?.resolve(false);
    };

    if (!device) return null;
    if (attemptId && isRetryPending && !isSigning && precomposedForm?.trading) {
        return <ConfirmActionModal device={device} onCancel={() => closeRetry(attemptId)} />;
    }

    if (
        !account ||
        !precomposedTx ||
        !precomposedForm ||
        (account.networkType === 'cardano' && review.source === 'staking')
    ) {
        // TODO: special case for Connect Popup
        return <ConfirmActionModal device={device} />;
    }

    if (shouldCheckTxTimeValidity && hasTxReviewExpired && !isSending) {
        return <ExpiredTxValidityModal onTryAgain={handleTryAgain} onCancel={onCancel} />;
    }

    const tokenMetadataSources = transactionReviewOutputsToTokenMetadataSources(
        account.symbol,
        outputs,
        precomposedTx.token,
    );

    // The review must label the tokens the signed transaction carries even when no
    // account holds them yet or their contract is cased differently from the stored one.
    return (
        <TokenMetadataProvider sources={tokenMetadataSources}>
            <TransactionReviewModalBodyInner
                account={account}
                outputs={outputs}
                decision={decision}
                review={review}
                tryAgainSignTx={tryAgainSignTx}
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
        </TokenMetadataProvider>
    );
};
