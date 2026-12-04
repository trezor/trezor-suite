import { isStakingPositionDelegatedOutside } from '@suite-common/earn-staking';
import { useNow } from '@trezor/react-utils';

import { useStakingPositionDetail } from '../useStakingPositionDetail';

/** `confirming`: the stake transaction is not mined yet. `activating`: it is, without a reward yet. */
export type CardanoActivationStatus = 'confirming' | 'activating';

const ACTIVATION_REFRESH_INTERVAL_MS = 60_000;

// The position dates the activation of a delegation from its mined transaction to the longest
// activation, and leaves it there, so the status settles it by the time: a delegation that earns
// nothing past it is not activating any more.
export const useCardanoActivationStatus = (): CardanoActivationStatus | null => {
    const { descriptor, position } = useStakingPositionDetail();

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
    const isActivating =
        activation !== null && (activation.availableAt === null || now < activation.availableAt);

    return isDelegatedToOfferedPool && isActivating ? 'activating' : null;
};
