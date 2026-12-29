import type { StakingCustomFee } from '@suite-common/earn-staking-common';
import type { NetworkType } from '@suite-common/wallet-config';
import type { FormState } from '@suite-common/wallet-types';

type ToStakingCustomFeeParams = Pick<
    FormState,
    'selectedFee' | 'feePerUnit' | 'feeLimit' | 'maxFeePerGas' | 'maxPriorityFeePerGas'
> & {
    networkType: NetworkType;
    isEip1559: boolean;
};

export const toStakingCustomFee = ({
    selectedFee,
    feePerUnit,
    feeLimit,
    maxFeePerGas,
    maxPriorityFeePerGas,
    networkType,
    isEip1559,
}: ToStakingCustomFeeParams): StakingCustomFee | undefined => {
    if (selectedFee !== 'custom' || !feePerUnit) return undefined;

    if (networkType !== 'ethereum') {
        return { feePerUnit, ...(feeLimit ? { feeLimit } : {}) };
    }

    if (!feeLimit) return undefined;

    if (!isEip1559) return { feePerUnit, feeLimit };

    if (!maxFeePerGas || !maxPriorityFeePerGas) return undefined;

    return { feePerUnit, feeLimit, maxFeePerGas, maxPriorityFeePerGas };
};
