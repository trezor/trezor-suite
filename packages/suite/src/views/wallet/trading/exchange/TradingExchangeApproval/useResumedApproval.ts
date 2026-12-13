import { useEffect, useEffectEvent, useRef, useState } from 'react';

import type { ExchangeTrade } from 'invity-api';

import { usePreviousDefined } from '@trezor/react-utils';

import { type useExchangeApproval } from '#src/hooks/wallet/trading/form/exchange/useExchangeApproval';

type UseResumedApprovalParams = {
    quote: ExchangeTrade | undefined;
    pendingApprovalTxid: string | undefined;
    confirmApproval: ReturnType<typeof useExchangeApproval>['confirmApproval'];
};

export const useResumedApproval = ({
    quote,
    pendingApprovalTxid,
    confirmApproval,
}: UseResumedApprovalParams) => {
    const previousTxid = usePreviousDefined(pendingApprovalTxid);
    const [isConfirming, setIsConfirming] = useState(false);
    const previousPendingApprovalTxidRef = useRef(pendingApprovalTxid);

    const confirmResumedApproval = useEffectEvent(() => {
        if (
            pendingApprovalTxid ||
            !previousTxid ||
            quote?.status === 'APPROVAL_PENDING' ||
            !quote?.receiveAddress
        ) {
            return;
        }

        setIsConfirming(true);
        confirmApproval({ trade: quote, receiveAddress: quote.receiveAddress }).finally(() =>
            setIsConfirming(false),
        );
    });

    useEffect(() => {
        if (pendingApprovalTxid === previousPendingApprovalTxidRef.current) {
            return;
        }
        previousPendingApprovalTxidRef.current = pendingApprovalTxid;
        confirmResumedApproval();
    }, [pendingApprovalTxid]);

    return {
        isConfirming,
        txid: pendingApprovalTxid ?? (isConfirming ? previousTxid : undefined),
    };
};
