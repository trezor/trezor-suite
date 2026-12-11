import {
    type StakingFeeInfo,
    type StakingNetworkFeeLevel,
    stakingNetworkFeeLevelSchema,
} from '@suite-common/earn-staking-common';
import type { FeeInfo } from '@suite-common/wallet-types';
import type { FeeLevel } from '@trezor/connect-common';

const toStakingNetworkFeeLevel = (level: FeeLevel): StakingNetworkFeeLevel | null => {
    const parsed = stakingNetworkFeeLevelSchema.safeParse({
        label: level.label,
        feePerUnit: level.feePerUnit,
        ...(level.maxFeePerGas === undefined ? {} : { maxFeePerGas: level.maxFeePerGas }),
        ...(level.maxPriorityFeePerGas === undefined
            ? {}
            : { maxPriorityFeePerGas: level.maxPriorityFeePerGas }),
    });

    return parsed.success ? parsed.data : null;
};

/** Maps the app's converted fee info onto the contract: the rates of the low, normal and high levels. */
export const toStakingFeeInfo = (feeInfo: FeeInfo): StakingFeeInfo => ({
    levels: feeInfo.levels.flatMap(level => {
        const networkLevel = toStakingNetworkFeeLevel(level);

        return networkLevel === null ? [] : [networkLevel];
    }),
});
