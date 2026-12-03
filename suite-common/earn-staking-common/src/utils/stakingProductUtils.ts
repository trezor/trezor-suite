import type { StakingProductDescriptor } from '../stakingProductDescriptor';

export type StakingProductCriteria = Partial<
    Pick<StakingProductDescriptor, 'networkType' | 'networkSymbol' | 'providerId' | 'type'>
>;

// Every given field must match; a field left out does not narrow.
export const isStakingProductOf = (
    descriptor: StakingProductDescriptor,
    { networkType, networkSymbol, providerId, type }: StakingProductCriteria,
): boolean =>
    (networkType === undefined || descriptor.networkType === networkType) &&
    (networkSymbol === undefined || descriptor.networkSymbol === networkSymbol) &&
    (providerId === undefined || descriptor.providerId === providerId) &&
    (type === undefined || descriptor.type === type);
