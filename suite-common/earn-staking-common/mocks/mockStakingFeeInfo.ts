import { type StakingFeeInfo, type StakingNetworkFeeLevel } from '../src';

export const mockStakingNetworkFeeLevel = (
    overrides: Partial<StakingNetworkFeeLevel> = {},
): StakingNetworkFeeLevel => ({
    label: 'normal',
    feePerUnit: '2.1',
    maxFeePerGas: '2.1',
    maxPriorityFeePerGas: '1',
    ...overrides,
});

export const mockStakingFeeInfo = (overrides: Partial<StakingFeeInfo> = {}): StakingFeeInfo => ({
    levels: [
        mockStakingNetworkFeeLevel({ label: 'low', feePerUnit: '1', maxFeePerGas: '1' }),
        mockStakingNetworkFeeLevel(),
        mockStakingNetworkFeeLevel({
            label: 'high',
            feePerUnit: '3',
            maxFeePerGas: '3',
        }),
    ],
    ...overrides,
});
