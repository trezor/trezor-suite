import { isStakingPositionDelegatedOutside, useStakingPeriods } from '@suite-common/earn-staking';
import { useNow } from '@trezor/react-utils';

import { useStakingPositionDetail } from '../useStakingPositionDetail';

/**
 * `confirming`: the stake transaction is not confirmed yet. `activating`: it is, and the delegation
 * is still activating. `awaiting-first-reward`: the delegation is active, without a reward yet.
 */
export type CardanoActivationStatus = 'confirming' | 'activating' | 'awaiting-first-reward';

const ACTIVATION_REFRESH_INTERVAL_MS = 60_000;
const DAY_MS = 24 * 60 * 60 * 1000;

// The rewards of an epoch are paid two epochs after it, so a delegation's first reward comes two
// reward periods after its activation: 15 to 20 days after the delegation on Cardano.
const FIRST_REWARD_DELAY_PERIODS = 2;

type CardanoFirstRewardDays = { minDays: number; maxDays: number };

/** When the first reward of a delegation is due, in days after it; null until the periods are known. */
export const useCardanoFirstRewardDays = (): CardanoFirstRewardDays | null => {
    const { descriptor } = useStakingPositionDetail();
    const { entryPeriodDays, rewardPeriodDays } = useStakingPeriods(descriptor.id);

    if (entryPeriodDays === null || rewardPeriodDays === null) {
        return null;
    }

    const delayDays = FIRST_REWARD_DELAY_PERIODS * rewardPeriodDays;

    const minDays = rewardPeriodDays + delayDays;
    const maxDays = entryPeriodDays + delayDays;

    return { minDays, maxDays };
};

// The position dates the activation of a delegation from its confirmed transaction to the longest
// activation, and ends it with the first reward. The card waits for that reward past the
// activation, until the latest it is due: a delegation that earns nothing by then is not waiting
// for a first reward any more.
export const useCardanoActivationStatus = (): CardanoActivationStatus | null => {
    const { descriptor, position } = useStakingPositionDetail();
    const firstRewardDays = useCardanoFirstRewardDays();

    const activation = position?.activations[0] ?? null;
    const now = useNow(activation?.availableAt == null ? null : ACTIVATION_REFRESH_INTERVAL_MS);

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

    if (!isDelegatedToOfferedPool || activation === null) {
        return null;
    }

    if (activation.availableAt === null || now < activation.availableAt) {
        return 'activating';
    }

    const firstRewardDueAt =
        activation.startedAt === null || firstRewardDays === null
            ? null
            : activation.startedAt + firstRewardDays.maxDays * DAY_MS;

    if (firstRewardDueAt !== null && now < firstRewardDueAt) {
        return 'awaiting-first-reward';
    }

    return null;
};
