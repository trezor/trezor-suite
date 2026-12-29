import {
    CARDANO_CURRENT_DREP_OPTION,
    type CardanoDrepOption,
    type StakingAmount,
    type StakingProductLimits,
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
import { type Account, type StakingLimits } from '@suite-common/wallet-types';
import { getAccountDecimals } from '@suite-common/wallet-utils';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
    isCardanoDrepIdCip129,
} from '@trezor/network-cardano-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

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
