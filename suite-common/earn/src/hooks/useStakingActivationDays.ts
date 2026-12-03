import { useSelector } from 'react-redux';

import {
    type StakingPositionEntry,
    type StakingRootState,
    selectStakingAccountPositionEntry,
    selectStakingPosition,
    selectStakingProductDescriptor,
    useStakingDaysUntil,
} from '@suite-common/earn-staking';
import { useEthereumValidatorsQueue } from '@suite-common/earn-staking-api';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';

const SECOND_MS = 1000;

// An Ethereum deposit waits in the validators queue as it stood when the stake mined, so the days
// until activation read the queue at that time, as legacy did; the position dates it from today's.
// Without a product it reads the account's counted position.
export const useStakingActivationDays = (
    accountKey: AccountKey,
    productId?: StakingPositionEntry['descriptor']['id'],
): number | null => {
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const position = useSelector((state: StakingRootState) =>
        productId === undefined
            ? (selectStakingAccountPositionEntry(state, accountKey)?.position ?? null)
            : selectStakingPosition(state, accountKey, productId),
    );

    const networkType = useSelector((state: StakingRootState) =>
        productId === undefined
            ? (selectStakingAccountPositionEntry(state, accountKey)?.descriptor.networkType ?? null)
            : (selectStakingProductDescriptor(state, productId)?.networkType ?? null),
    );

    const activation = position?.activations[0] ?? null;
    const startedAt = activation?.startedAt ?? null;

    const isQueued = startedAt !== null && networkType === 'ethereum';

    const { data: queue } = useEthereumValidatorsQueue(
        {
            account: account ?? null,
            timestamp: startedAt === null ? undefined : Math.floor(startedAt / SECOND_MS),
        },
        { enabled: isQueued },
    );

    const queuedAvailableAt =
        isQueued && queue?.addingDelay !== undefined && queue.activationTime !== undefined
            ? startedAt + (queue.addingDelay + queue.activationTime) * SECOND_MS
            : null;

    return useStakingDaysUntil(queuedAvailableAt ?? activation?.availableAt ?? null);
};
