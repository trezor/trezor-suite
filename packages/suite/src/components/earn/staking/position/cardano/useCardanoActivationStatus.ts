import { isStakingPositionDelegatedOutside } from '@suite-common/earn-staking';
import { getTxStakeType, selectAccountStakeTypeTransactions } from '@suite-common/wallet-core';
import { isPending, isPositiveBalance } from '@suite-common/wallet-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { useStakingPositionDetail } from '../useStakingPositionDetail';

/** `confirming`: the stake transaction is not mined yet. `activating`: it is, without a reward yet. */
export type CardanoActivationStatus = 'confirming' | 'activating';

// Cardano dates no activation, so a delegation to an offered pool counts as activating until its
// first reward, as legacy read it. A claim empties the reward balance of an active delegation too,
// which the last confirmed staking transaction tells apart.
export const useCardanoActivationStatus = (): CardanoActivationStatus | null => {
    const { account, descriptor, position } = useStakingPositionDetail();

    const isLastStakingTransactionClaim = useSelector(state => {
        const lastConfirmedTransaction = selectAccountStakeTypeTransactions(
            state,
            account.key,
        ).find(transaction => !isPending(transaction));

        return (
            lastConfirmedTransaction !== undefined &&
            getTxStakeType(lastConfirmedTransaction) === 'claim'
        );
    });

    if (descriptor.networkType !== 'cardano' || position === null) {
        return null;
    }

    const pendingOperation = position.pendingTransactions[0]?.operation ?? null;

    // A stake also confirms on a position of another pool, as an update of the provider is.
    if (pendingOperation === 'stake') {
        return 'confirming';
    }

    if (pendingOperation !== null) {
        return null;
    }

    const isDelegatedToOfferedPool =
        position.targets.length > 0 && !isStakingPositionDelegatedOutside({ position, descriptor });
    const hasEarnedReward = isPositiveBalance(position.balances.rewards);

    return isDelegatedToOfferedPool && !hasEarnedReward && !isLastStakingTransactionClaim
        ? 'activating'
        : null;
};
