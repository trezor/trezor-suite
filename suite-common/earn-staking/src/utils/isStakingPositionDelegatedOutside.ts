import type { StakingPosition, StakingProductDescriptor } from '@suite-common/earn-staking-common';

export type IsStakingPositionDelegatedOutsideParams = {
    position: Pick<StakingPosition, 'targets'>;
    descriptor: Pick<StakingProductDescriptor, 'operations'>;
};

// Delegated to an operator Suite does not offer: the position targets one and its product takes no
// new stake, on any platform. A registered stake key without a pool is delegated nowhere.
export const isStakingPositionDelegatedOutside = ({
    position,
    descriptor,
}: IsStakingPositionDelegatedOutsideParams): boolean =>
    position.targets.length > 0 && !descriptor.operations.includes('stake');
