import { toStakingCustomFee } from '@suite-common/earn-staking';
import {
    STAKING_FEE_LEVEL_LABELS,
    type StakingCustomFee,
    type StakingFeeLevelLabel,
} from '@suite-common/earn-staking-common';
import { type NetworkType } from '@suite-common/wallet-config';
import { type FormState } from '@suite-common/wallet-types';
import { isArrayMember } from '@trezor/utils';

export type StakingFeeChoice = {
    feeLevel: StakingFeeLevelLabel;
    customFee: StakingCustomFee | undefined;
};

export const EMPTY_STAKING_FEE_DRAFT: FormState = {
    outputs: [],
    options: [],
    selectedFee: 'normal',
    feePerUnit: '',
    feeLimit: '',
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
};

type GetStakingFeeChoiceParams = {
    feeDraft: FormState | null | undefined;
    networkType: NetworkType | undefined;
    isEip1559: boolean;
};

const DEFAULT_STAKING_FEE_CHOICE: StakingFeeChoice = { feeLevel: 'normal', customFee: undefined };

export const getStakingFeeChoice = ({
    feeDraft,
    networkType,
    isEip1559,
}: GetStakingFeeChoiceParams): StakingFeeChoice => {
    if (feeDraft == null || networkType === undefined) return DEFAULT_STAKING_FEE_CHOICE;

    const { selectedFee, feePerUnit, feeLimit, maxFeePerGas, maxPriorityFeePerGas } = feeDraft;

    return {
        feeLevel:
            selectedFee !== undefined && isArrayMember(selectedFee, STAKING_FEE_LEVEL_LABELS)
                ? selectedFee
                : 'normal',
        customFee: toStakingCustomFee({
            selectedFee,
            feePerUnit,
            feeLimit,
            maxFeePerGas,
            maxPriorityFeePerGas,
            networkType,
            isEip1559,
        }),
    };
};
