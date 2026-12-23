import { useState } from 'react';

import { selectStakingReview } from '@suite-common/earn-staking';
import { selectAccountByKey } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

import { toStakingTxReviewState } from './stakingTransactionReview';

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

    const stakingTxReview =
        stakingReview === null || stakingAccount === null
            ? null
            : toStakingTxReviewState({ review: stakingReview, account: stakingAccount });

    return { stakingReview, stakingAccount, stakingTxReview };
};
