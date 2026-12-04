import { type StakingPosition, StakingAmount, StakingProviderId } from '../src';
import { mockStakingProductDescriptor } from './mockStakingProductDescriptor';

export const mockStakingPosition = (overrides: Partial<StakingPosition> = {}): StakingPosition => ({
    productId: mockStakingProductDescriptor().id,
    status: 'active',
    lockup: 'locked',
    balances: {
        staked: StakingAmount.orThrow('2000000000000000000'),
        pending: StakingAmount.orThrow('0'),
        unstaking: StakingAmount.orThrow('500000000000000000'),
        withdrawable: StakingAmount.orThrow('0'),
        rewards: StakingAmount.orThrow('12000000000000000'),
    },
    activations: [],
    unlocks: [
        {
            amount: StakingAmount.orThrow('500000000000000000'),
            availableAt: 1_777_000_000_000,
        },
    ],
    targets: [
        {
            address: '0xD523794C879D9eC028960a231F866758e405bE34',
            providerId: StakingProviderId.orThrow('everstake'),
            name: 'Everstake',
            amount: StakingAmount.orThrow('2000000000000000000'),
        },
    ],
    operations: ['stake', 'unstake'],
    pendingTransactions: [],
    warnings: [],
    details: null,
    revalidateAt: null,
    ...overrides,
});
