import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type StakingNetworkType,
    type StakingProductDescriptor,
    getStakingProductId,
    stakingAmountSchema,
    stakingProviderIdSchema,
} from '../src';

// The mock follows the registered products, so a fixture names its symbol only.
const NETWORK_TYPE_BY_SYMBOL: Partial<Record<string, StakingNetworkType>> = {
    eth: 'ethereum',
    thod: 'ethereum',
    sol: 'solana',
    dsol: 'solana',
    ada: 'cardano',
    trx: 'tron',
};

const defaults: Omit<StakingProductDescriptor, 'id'> = {
    name: 'Mocked product',
    networkSymbol: asNetworkSymbol('eth'),
    networkType: 'ethereum',
    asset: { kind: 'native' },
    providerId: stakingProviderIdSchema.parse('everstake'),
    type: 'pooled',
    operations: ['stake', 'unstake', 'withdraw'],
    exclusivity: 'none',
    rateKind: 'apy',
    rewardsKind: 'compounded',
    limits: {
        minStakeAmount: stakingAmountSchema.parse('100000000000000000'),
        maxStakeAmount: stakingAmountSchema.parse('1000000000000000000000'),
        minWithdrawalAmount: stakingAmountSchema.parse('30000000000000'),
        feeBufferBalance: stakingAmountSchema.parse('10000000000000000'),
        minBalanceForStaking: stakingAmountSchema.parse('110000000000000000'),
        minStakeAmountForDashboard: stakingAmountSchema.parse('100000000000000000'),
        registrationDeposit: stakingAmountSchema.parse('0'),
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
    transactionFlows: {},
    isCountedInAccountTotals: true,
};

// The flows follow the operations, as the ethereum and solana products report the principal
// withdrawal as a claim, so a fixture that narrows the operations stays valid.
const getDefaultTransactionFlows = (
    operations: StakingProductDescriptor['operations'],
): StakingProductDescriptor['transactionFlows'] =>
    operations.includes('withdraw') ? { withdraw: 'claim' } : {};

export const mockStakingProductDescriptor = (
    overrides: Partial<StakingProductDescriptor> = {},
): StakingProductDescriptor => {
    const networkSymbol = overrides.networkSymbol ?? defaults.networkSymbol;
    const operations = overrides.operations ?? defaults.operations;
    const descriptor = {
        ...defaults,
        networkType: NETWORK_TYPE_BY_SYMBOL[networkSymbol] ?? defaults.networkType,
        transactionFlows: getDefaultTransactionFlows(operations),
        ...overrides,
    };

    return { ...descriptor, id: overrides.id ?? getStakingProductId(descriptor) };
};
