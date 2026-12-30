import {
    type ResolvedStakingProductAccess,
    getStakingOperationAvailability,
} from '@suite-common/earn-staking';
import {
    type StakingPosition,
    hasPendingStakingOperation,
    hasStakingPositionWarning,
} from '@suite-common/earn-staking-common';

export type StakingClaimBlockedReason =
    'switched-off' | 'cooldown' | 'missing-drep' | 'transaction-pending' | 'not-offered';

type GetStakingClaimBlockedReasonParams = {
    position: StakingPosition;
    access: ResolvedStakingProductAccess;
    isClaimOnCooldown: boolean;
};

export const getStakingClaimBlockedReason = ({
    position,
    access,
    isClaimOnCooldown,
}: GetStakingClaimBlockedReasonParams): StakingClaimBlockedReason | null => {
    if (access.disabled.claim?.kind === 'message-system') return 'switched-off';
    if (isClaimOnCooldown) return 'cooldown';
    if (hasStakingPositionWarning(position, 'missing-drep')) return 'missing-drep';
    if (hasPendingStakingOperation(position, 'claim')) return 'transaction-pending';

    const isClaimUnavailable =
        getStakingOperationAvailability({ position, access, operation: 'claim' }) === 'unavailable';

    if (!isClaimUnavailable) return null;

    return hasPendingStakingOperation(position) ? 'transaction-pending' : 'not-offered';
};
