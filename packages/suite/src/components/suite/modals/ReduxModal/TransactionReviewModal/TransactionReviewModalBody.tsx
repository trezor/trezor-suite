import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import { selectAccountIncludingChosenInTrading } from '@suite/account';
import { events, injectDesktopAnalytics, redactRouterUrl } from '@suite/analytics';
import { closeModal, preserveModalOnTxTimeout } from '@suite/modal';
import { selectRouterUrl } from '@suite/router';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { useYieldVaultName } from '@suite-common/earn-stablecoin';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    TokenMetadataProvider,
    transactionReviewOutputsToTokenMetadataSources,
} from '@suite-common/token';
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
import { type TransactionReview } from './utils';
import { ConfirmActionModal } from '../DeviceContextModal/ConfirmActionModal';
import { ExpiredTxValidityModal } from '../UserContextModal/TxDetailModal/ExpiredTxValidityModal';

export type TransactionReviewModalBodyProps = {
    deviceKey: DeviceKey | undefined;
    decision: Deferred<boolean, string | number | undefined> | undefined;
    review: TransactionReview;
    tryAgainSignTx: () => void;
    cancelSignTx: () => void;
    isRbfConfirmedError?: boolean;
    precomposedForm?: FormState;
};

export const TransactionReviewModalBody = ({
    deviceKey,
    decision,
    review,
    tryAgainSignTx,
    cancelSignTx,
    precomposedForm,
    isRbfConfirmedError,
}: TransactionReviewModalBodyProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const account = useSelector(selectAccountIncludingChosenInTrading);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const yieldTxReview = useSelector(selectYieldTxReview);
    const swapSlippage = useSelector(selectTradingExchangeSelectedQuoteSwapSlippage);

    const isYield = Boolean(yieldTxReview);
    const vaultName = useYieldVaultName({ enabled: isYield, account, precomposedForm });
    const availableRewards = isYield ? yieldTxReview.availableRewards : undefined;
    const [isSending, setIsSending] = useState(false);
    const { precomposedTx, serializedTx } = review.txInfoState;
    const [hasTxReviewExpired, setHasTxReviewExpired] = useState(false);
    const prevSerializedTxRef = useRef(serializedTx);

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
        if (!shouldCheckTxTimeValidity) {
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
    }, [deadline, dispatch, isSending, shouldCheckTxTimeValidity]);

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
            if (cancel && !serializedTx && !isSending) {
                dispatch(preserveModalOnTxTimeout());
                TrezorConnect.cancel({ reason: 'tx-timeout' });
            }

            setHasTxReviewExpired(false);
            tryAgainSignTx();

            analytics.report({
                type: events.transactionTimeoutRetryEvent.name,
                payload: { url: redactRouterUrl(url) },
            });
        },
        [dispatch, isSending, serializedTx, tryAgainSignTx, url, analytics],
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
        (account.networkType === 'cardano' && review.source === 'stake')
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
                deviceKey={deviceKey}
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
