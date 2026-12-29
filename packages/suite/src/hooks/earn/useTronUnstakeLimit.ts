import {
    TRON_UNLOCKS_REFRESH_INTERVAL_MS,
    selectStakingPosition,
    settleTronUnlocks,
} from '@suite-common/earn-staking';
import {
    type StakingProductId,
    TRON_MAX_PENDING_UNSTAKES,
} from '@suite-common/earn-staking-common';
import { type AccountKey } from '@suite-common/wallet-types';
import { useNow } from '@trezor/react-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

type UseTronUnstakeLimitParams = {
    accountKey: AccountKey;
    productId: StakingProductId | null;
};

// The chain holds a fixed number of unstakes unlocking at a time. An account that has that many
// unstakes again once the earliest of them unlocks, which is the time this answers with.
export const useTronUnstakeLimit = ({
    accountKey,
    productId,
}: UseTronUnstakeLimitParams): number | null => {
    const position = useSelector(state =>
        productId === null ? null : selectStakingPosition(state, accountKey, productId),
    );

    const nowMs = useNow(TRON_UNLOCKS_REFRESH_INTERVAL_MS);

    const unlocks = position === null ? [] : settleTronUnlocks({ position, nowMs }).unlocks;

    if (unlocks.length < TRON_MAX_PENDING_UNSTAKES) {
        return null;
    }

    const unlockTimes = unlocks.flatMap(({ availableAt }) =>
        availableAt === null ? [] : [availableAt],
    );

    if (unlockTimes.length === 0) {
        return null;
    }

    return Math.min(...unlockTimes);
};
