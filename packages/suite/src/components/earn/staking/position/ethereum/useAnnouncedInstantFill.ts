import { useEffect, useRef, useState } from 'react';

import { getStakingPositionDetails } from '@suite-common/earn-staking';
import { type EverstakeInstantFill, type StakingPosition } from '@suite-common/earn-staking-common';

export type AnnouncedInstantFill = {
    fill: EverstakeInstantFill | null;
    dismiss: () => void;
};

// The pool fills at once only as the transaction confirms, so a fill of a transaction the position
// held as pending is news to tell; a fill the page opens on is history, as legacy read it.
export const useAnnouncedInstantFill = (position: StakingPosition | null): AnnouncedInstantFill => {
    const [fill, setFill] = useState<EverstakeInstantFill | null>(null);

    const instantFills = getStakingPositionDetails(position, 'everstake-pooled')?.instantFills;
    const pendingTransactions = position?.pendingTransactions;

    const previousPendingTxidsRef = useRef<ReadonlySet<string>>(new Set());

    useEffect(() => {
        const previousPendingTxids = previousPendingTxidsRef.current;
        const minedFill = instantFills?.find(({ txid }) => previousPendingTxids.has(txid));

        if (minedFill !== undefined) {
            setFill(minedFill);
        }

        previousPendingTxidsRef.current = new Set(pendingTransactions?.map(({ txid }) => txid));
    }, [instantFills, pendingTransactions]);

    const dismiss = () => setFill(null);

    return { fill, dismiss };
};
