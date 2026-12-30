import { useState } from 'react';

import { selectStakingReview, toStakingTxReviewState } from '@suite-common/earn-staking';
import { selectAccountByKey } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

export const useStakingTxReview = () => {
    const liveStakingReview = useSelector(selectStakingReview);
    const [heldStakingReview, setHeldStakingReview] = useState(liveStakingReview);

    if (liveStakingReview !== null && liveStakingReview !== heldStakingReview) {
        setHeldStakingReview(liveStakingReview);
    }

    const stakingReview = liveStakingReview ?? heldStakingReview;

    const stakingAccount = useSelector(state =>
        stakingReview === null ? null : selectAccountByKey(state, stakingReview.session.accountKey),
    );

    const shownTxReview =
        stakingReview === null || stakingAccount === null
            ? null
            : toStakingTxReviewState({ review: stakingReview, account: stakingAccount });

    const stakingTxReview =
        shownTxReview !== null && liveStakingReview === null
            ? { ...shownTxReview, isSignatureHeld: true }
            : shownTxReview;

    return { stakingReview, stakingAccount, stakingTxReview };
};
