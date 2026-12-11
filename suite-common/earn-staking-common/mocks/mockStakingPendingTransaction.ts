import type { StakingPendingTransaction } from '../src';

export const mockStakingPendingTransaction = (
    overrides: Partial<StakingPendingTransaction> = {},
): StakingPendingTransaction => ({
    type: 'sent',
    amount: '1000000000000000000',
    fee: '462000000000000',
    targets: [
        {
            n: 0,
            addresses: ['0xD523794C879D9eC028960a231F866758e405bE34'],
            isAddress: true,
            amount: '1000000000000000000',
        },
    ],
    tokens: [],
    internalTransfers: [],
    details: { vin: [], vout: [], size: 0, totalInput: '0', totalOutput: '0' },
    ...overrides,
});
