import { type StakingFeeInfo, type StakingNetworkFeeLevel } from '../src';

export const mockStakingNetworkFeeLevel = (
    overrides: Partial<StakingNetworkFeeLevel> = {},
): StakingNetworkFeeLevel => ({
    label: 'normal',
    feePerUnit: '2.1',
    feeLimit: '21000',
    maxFeePerGas: '2.1',
    maxPriorityFeePerGas: '1',
    blocks: 3,
    ...overrides,
});

export const mockStakingFeeInfo = (overrides: Partial<StakingFeeInfo> = {}): StakingFeeInfo => ({
    blockHeight: 21_000_000,
    blockTime: 12,
    levels: [
        mockStakingNetworkFeeLevel({ label: 'low', feePerUnit: '1', maxFeePerGas: '1', blocks: 6 }),
        mockStakingNetworkFeeLevel(),
        mockStakingNetworkFeeLevel({
            label: 'high',
            feePerUnit: '3',
            maxFeePerGas: '3',
            blocks: 1,
        }),
    ],
    ...overrides,
});
