import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import { events, injectDesktopAnalytics, redactRouterUrl } from '@suite/analytics';
import { preserveModalOnTxTimeout } from '@suite/modal';
import { selectRouterUrl } from '@suite/router';
import { type SerializedTx } from '@suite-common/wallet-core';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type UseTransactionReviewExpiryParams = {
    deadline: number;
    shouldCheckTxTimeValidity: boolean;
    serializedTx: SerializedTx | undefined;
    isSending: boolean;
    setIsSending: (isSending: boolean) => void;
    tryAgainSignTx: (() => void) | undefined;
};

/**
 * Cancels the signing on the device once the transaction in review is no longer valid, and signs
 * it again when the user asks to.
 */
export const useTransactionReviewExpiry = ({
    deadline,
    shouldCheckTxTimeValidity,
    serializedTx,
    isSending,
    setIsSending,
    tryAgainSignTx,
}: UseTransactionReviewExpiryParams) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const url = useSelector(selectRouterUrl);
    const [hasTxReviewExpired, setHasTxReviewExpired] = useState(false);
    const prevSerializedTxRef = useRef(serializedTx);

    // If the push fails (e.g. ExpiredTxValidity), clearSignedTransactionData clears serializedTx
    // while isSending remains true, blocking the expired-state "Try again" button.
    // Reset isSending so the expired UI can appear.
    useEffect(() => {
        if (prevSerializedTxRef.current && !serializedTx && isSending) {
            setIsSending(false);
        }
        prevSerializedTxRef.current = serializedTx;
    }, [isSending, serializedTx, setIsSending]);

    useEffect(() => {
        if (!shouldCheckTxTimeValidity) {
            return;
        }

        const timeLeft = Math.max(deadline - Date.now(), 0);
        let isMounted = true;

        const timeoutId = setTimeout(() => {
            if (isMounted && !isSending) {
                setHasTxReviewExpired(true);
                dispatch(preserveModalOnTxTimeout());
                TrezorConnect.cancel({ reason: 'tx-timeout' });
            }
        }, timeLeft);

        return () => {
            isMounted = false;
            clearTimeout(timeoutId);
        };
    }, [deadline, dispatch, isSending, shouldCheckTxTimeValidity]);

    const handleTryAgain = (shouldCancel: boolean) => {
        if (shouldCancel && !serializedTx && !isSending) {
            dispatch(preserveModalOnTxTimeout());
            TrezorConnect.cancel({ reason: 'tx-timeout' });
        }

        setHasTxReviewExpired(false);
        tryAgainSignTx?.();

        analytics.report({
            type: events.transactionTimeoutRetryEvent.name,
            payload: { url: redactRouterUrl(url) },
        });
    };

    return { hasTxReviewExpired, handleTryAgain };
};
