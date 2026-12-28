import {
    CARDANO_CURRENT_DREP_OPTION,
    type CardanoDrepOption,
    type StakingAmount,
    type StakingAmountBounds,
    type StakingCustomFee,
    type StakingProductLimits,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { type NetworkType } from '@suite-common/wallet-config';
import { CARDANO_EVERSTAKE_DREP } from '@suite-common/wallet-constants';
import {
    DEFAULT_VOTING_OPTION,
    type VotingDelegationOption,
    getCardanoVotingOption,
    hasCardanoLiveVoteDelegation,
    isCardanoStakedWithFiveBinaries,
} from '@suite-common/wallet-core';
import { type Account, type FormState, type StakingLimits } from '@suite-common/wallet-types';
import { getAccountDecimals } from '@suite-common/wallet-utils';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
    isCardanoDrepIdCip129,
} from '@trezor/network-cardano-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

const DECIMAL_AMOUNT = /^\d+(\.\d+)?$/;

export const toStakingFormAmount = (
    value: string | undefined,
    networkSymbol: NetworkSymbol,
): StakingAmount | null => {
    const decimals = getAccountDecimals(networkSymbol);

    if (value === undefined || decimals === undefined || !DECIMAL_AMOUNT.test(value)) return null;

    const amount = new BigNumber(value).shiftedBy(decimals);

    if (!amount.isInteger() || !amount.gt(0)) return null;

    return stakingAmountSchema.parse(amount.toFixed());
};

export const isStakingAmountInBounds = (
    amount: StakingAmount | null,
    bounds: StakingAmountBounds | null,
) =>
    amount !== null &&
    bounds !== null &&
    new BigNumber(amount).gte(bounds.min) &&
    new BigNumber(amount).lte(bounds.max);

export const toStakingFormLimits = (
    limits: StakingProductLimits,
    networkSymbol: NetworkSymbol,
): StakingLimits => {
    const toUnits = (amount: StakingAmount) =>
        new BigNumber(amount).shiftedBy(-(getAccountDecimals(networkSymbol) ?? 0));

    return {
        MIN_AMOUNT_FOR_STAKING: toUnits(limits.minStakeAmount),
        MAX_AMOUNT_FOR_STAKING: toUnits(limits.maxStakeAmount),
        MIN_FOR_WITHDRAWALS: toUnits(limits.minWithdrawalAmount),
        MIN_BALANCE_FOR_FEE_BUFFER: toUnits(limits.feeBufferBalance),
        MIN_BALANCE_FOR_STAKING: toUnits(limits.minBalanceForStaking),
    };
};

export const isStakingFeeAdjustable = (networkType: NetworkType) => networkType !== 'cardano';

type CustomFeeFields = Pick<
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
}: CustomFeeFields): StakingCustomFee | undefined => {
    if (selectedFee !== 'custom' || !feePerUnit) return undefined;

    if (networkType !== 'ethereum') {
        return { feePerUnit, ...(feeLimit ? { feeLimit } : {}) };
    }

    if (!feeLimit) return undefined;

    if (!isEip1559) return { feePerUnit, feeLimit };

    if (!maxFeePerGas || !maxPriorityFeePerGas) return undefined;

    return { feePerUnit, feeLimit, maxFeePerGas, maxPriorityFeePerGas };
};

export const toCardanoDrepOption = (option: VotingDelegationOption): CardanoDrepOption | null => {
    switch (option.type) {
        case 'current':
            return { kind: 'current' };
        case 'abstain':
            return { kind: 'drep', drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID };
        case 'no_confidence':
            return { kind: 'drep', drepId: CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID };
        case 'everstake':
            return { kind: 'drep', drepId: CARDANO_EVERSTAKE_DREP.bech32 };
        case 'another_drep':
            return isCardanoDrepIdCip129(option.drepId)
                ? { kind: 'drep', drepId: option.drepId }
                : null;
        default:
            return exhaustive(option);
    }
};

export const toVotingDelegationOption = (drep: string): VotingDelegationOption =>
    drep === CARDANO_CURRENT_DREP_OPTION
        ? { type: 'current' }
        : (getCardanoVotingOption(drep) ?? DEFAULT_VOTING_OPTION);

export const getInitialStakeVotingOption = (account: Account): VotingDelegationOption =>
    hasCardanoLiveVoteDelegation(account) && !isCardanoStakedWithFiveBinaries(account)
        ? { type: 'current' }
        : DEFAULT_VOTING_OPTION;
