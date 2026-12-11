import {
    STAKING_FEE_LEVEL_LABELS,
    type StakingFeeInfo,
    type StakingNetworkFeeLevel,
} from '@suite-common/earn-staking-common';
import type { FeeInfo } from '@suite-common/wallet-types';
import type { FeeLevel } from '@trezor/connect-common';
import { isArrayMember } from '@trezor/utils';

// The send form fills the custom level from the user's input; the engine passes that input apart,
// as the custom fee, so the placeholder level the conversion appends is not a network level.
const NETWORK_FEE_LEVEL_LABELS = STAKING_FEE_LEVEL_LABELS.filter(label => label !== 'custom');

const toStakingNetworkFeeLevel = (level: FeeLevel): StakingNetworkFeeLevel | null => {
    if (!isArrayMember(level.label, NETWORK_FEE_LEVEL_LABELS)) {
        return null;
    }

    return {
        label: level.label,
        feePerUnit: level.feePerUnit,
        blocks: level.blocks,
        ...(level.feeLimit === undefined ? {} : { feeLimit: level.feeLimit }),
        ...(level.maxFeePerGas === undefined ? {} : { maxFeePerGas: level.maxFeePerGas }),
        ...(level.maxPriorityFeePerGas === undefined
            ? {}
            : { maxPriorityFeePerGas: level.maxPriorityFeePerGas }),
    };
};

/**
 * Maps the app's converted fee info onto the contract: the low, normal and high levels with the
 * fields the kits price with. Bitcoin's economy tier and the custom placeholder are left out.
 */
export const toStakingFeeInfo = (feeInfo: FeeInfo): StakingFeeInfo => ({
    blockHeight: feeInfo.blockHeight,
    blockTime: feeInfo.blockTime,
    levels: feeInfo.levels.flatMap(level => {
        const networkLevel = toStakingNetworkFeeLevel(level);

        return networkLevel === null ? [] : [networkLevel];
    }),
});
