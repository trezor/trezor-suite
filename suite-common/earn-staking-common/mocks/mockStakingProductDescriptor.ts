import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type StakingProductDescriptor,
    getStakingProductId,
    StakingAmount,
    StakingProviderId,
} from '../src';

const defaults: Omit<StakingProductDescriptor, 'id'> = {
    name: 'Mocked product',
    networkSymbol: asNetworkSymbol('eth'),
    asset: { kind: 'native' },
    providerId: StakingProviderId.orThrow('everstake'),
    type: 'pooled',
    operations: ['stake', 'unstake', 'withdraw'],
    exclusivity: 'none',
    rateKind: 'apy',
    rewardsKind: 'compounded',
    limits: {
        minStakeAmount: StakingAmount.orThrow('100000000000000000'),
        maxStakeAmount: StakingAmount.orThrow('1000000000000000000000'),
        minWithdrawalAmount: StakingAmount.orThrow('30000000000000'),
        feeBufferBalance: StakingAmount.orThrow('10000000000000000'),
        minBalanceForStaking: StakingAmount.orThrow('110000000000000000'),
        minStakeAmountForDashboard: StakingAmount.orThrow('100000000000000000'),
        registrationDeposit: StakingAmount.orThrow('0'),
    },
    options: [{ key: 'instant', kind: 'boolean' }],
    consentKey: 'staking:everstake',
    platforms: {
        desktop: { access: 'manage' },
        mobile: { access: 'manage' },
    },
    messageSystemFeatures: {
        stake: 'eth.staking.stake',
        unstake: 'eth.staking.unstake',
        withdraw: 'eth.staking.claim',
    },
    minFirmware: {},
    isCountedInAccountTotals: true,
};

export const mockStakingProductDescriptor = (
    overrides: Partial<StakingProductDescriptor> = {},
): StakingProductDescriptor => {
    const descriptor = { ...defaults, ...overrides };

    return { ...descriptor, id: overrides.id ?? getStakingProductId(descriptor) };
};
