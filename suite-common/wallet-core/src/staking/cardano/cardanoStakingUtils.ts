import { FIVE_BINARIES_POOLS } from '@suite-common/wallet-config';
import { CARDANO_EVERSTAKE_DREP } from '@suite-common/wallet-constants';
import { type Account, type StakeType } from '@suite-common/wallet-types';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
    getCardanoDrepId,
} from '@trezor/network-cardano-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { type VotingDelegationOption } from './cardanoStakingTypes';

// The DRep codec lives with the network; the write side still reaches it from here.
export {
    areCardanoDrepIdsEqual,
    getCardanoDrepId,
    isCardanoDrepIdCip129,
    normalizeCardanoDrepId,
    validateCardanoDrep,
} from '@trezor/network-cardano-suite-common';

const isCardanoStakingActive = (account: Account | null) => {
    if (!account?.misc || account.networkType !== 'cardano') return false;

    const { isActive } = account.misc.staking;

    return isActive;
};

const getCardanoAccountPoolId = (account?: Account) => {
    if (account?.networkType !== 'cardano') return null;

    const poolId = account.misc?.staking?.poolId;

    return poolId || null;
};

export const getCardanoAccountDrepId = (account?: Account) => {
    if (account?.networkType !== 'cardano') return null;

    const drep = account.misc?.staking?.drep;
    if (!drep?.drep_id) return null;

    return getCardanoDrepId({ drepId: drep.drep_id, hasScript: !!drep.has_script });
};

export const hasCardanoLiveVoteDelegation = (account?: Account) =>
    !!isCardanoStakingActive(account ?? null) && !!getCardanoAccountDrepId(account);

// The voting option a canonical DRep id stands for; without one, the account votes for no DRep.
export const getCardanoVotingOption = (
    drepId: string | null,
): VotingDelegationOption | undefined => {
    switch (drepId) {
        case null:
            return undefined;
        case CARDANO_ALWAYS_ABSTAIN_DREP_ID:
            return { type: 'abstain' };
        case CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID:
            return { type: 'no_confidence' };
        case CARDANO_EVERSTAKE_DREP.bech32:
            return { type: 'everstake' };
        default:
            return { type: 'another_drep', drepId };
    }
};

export const getCardanoCurrentVotingOption = (
    account?: Account,
): VotingDelegationOption | undefined => getCardanoVotingOption(getCardanoAccountDrepId(account));

export const isCardanoStakedWithFiveBinaries = (account: Account) => {
    const accountPoolId = getCardanoAccountPoolId(account);
    if (!accountPoolId) return false;

    return FIVE_BINARIES_POOLS.includes(accountPoolId);
};

type CardanoSpecific = NonNullable<WalletAccountTransaction['cardanoSpecific']>;
export const subtypeToStakeTypeMap: Record<Required<CardanoSpecific>['subtype'], StakeType> = {
    stake_delegation: 'stake',
    stake_registration: 'stake',
    stake_deregistration: 'unstake',
    withdrawal: 'claim',
    governance_delegation: 'change-delegate',
};

export const isCardanoStakingTx = (transaction: WalletAccountTransaction) =>
    transaction.cardanoSpecific?.subtype && !transaction.tokens.length;
