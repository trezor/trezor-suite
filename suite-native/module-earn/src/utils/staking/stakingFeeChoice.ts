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

export const getStakingFeeLevel = (
    feeDraft: FormState | null | undefined,
): StakingFeeLevelLabel => {
    const selectedFee = feeDraft?.selectedFee;

    if (selectedFee === undefined) {
        return 'normal';
    }

    if (!isArrayMember(selectedFee, STAKING_FEE_LEVEL_LABELS)) {
        return 'normal';
    }

    return selectedFee;
};

type GetStakingFeeChoiceParams = {
    feeDraft: FormState | null | undefined;
    networkType: NetworkType | undefined;
    isEip1559: boolean;
};

export const getStakingFeeChoice = ({
    feeDraft,
    networkType,
    isEip1559,
}: GetStakingFeeChoiceParams): StakingFeeChoice => {
    const feeLevel = getStakingFeeLevel(feeDraft);

    if (feeDraft == null || networkType === undefined) return { feeLevel, customFee: undefined };

    const { selectedFee, feePerUnit, feeLimit, maxFeePerGas, maxPriorityFeePerGas } = feeDraft;

    return {
        feeLevel,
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
