import { bech32 } from '@scure/base';

import { type AdaPools } from '@suite-common/earn-staking-api';
import { EVERSTAKE_POOLS, FIVE_BINARIES_POOLS } from '@suite-common/wallet-config';
import {
    CARDANO_EVERSTAKE_DREP,
    CARDANO_EVERSTAKE_STAKING_POOL,
} from '@suite-common/wallet-constants';
import {
    type Account,
    type StakeType,
    type SupportedCardanoNetworkSymbols,
    supportedCardanoNetworkSymbols,
} from '@suite-common/wallet-types';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
    getCardanoDrepId,
} from '@trezor/network-cardano-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber, isArrayMember } from '@trezor/utils';

import { type VotingDelegationOption } from './cardanoStakingTypes';

// The DRep codec lives with the network; the write side still reaches it from here.
export {
    type CardanoDrepCredential,
    areCardanoDrepIdsEqual,
    decodeCardanoDrepId,
    getCardanoDrepId,
    isCardanoDrepIdCip129,
    normalizeCardanoDrepId,
    validateCardanoDrep,
} from '@trezor/network-cardano-suite-common';

export function isSupportedAdaStakingNetworkSymbol(
    symbol: NetworkSymbol,
): symbol is SupportedCardanoNetworkSymbols {
    return isArrayMember(symbol, supportedCardanoNetworkSymbols);
}

export const isCardanoStakingActive = (account: Account | null) => {
    if (!account?.misc || account.networkType !== 'cardano') return false;

    const { isActive } = account.misc.staking;

    return isActive;
};

export const getCardanoAccountPoolId = (account?: Account) => {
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

export const isCardanoWithdrawalBlockedByMissingDrep = (account?: Account) => {
    if (account?.networkType !== 'cardano') return false;

    const rewards = account.misc?.staking?.rewards ?? '0';

    return new BigNumber(rewards).gt(0) && !hasCardanoLiveVoteDelegation(account);
};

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

export const isCardanoStakedWithEverstake = (
    account: Account,
    cardanoStakingPools?: AdaPools['pools'],
) => {
    const accountPoolId = getCardanoAccountPoolId(account);
    if (!accountPoolId) return false;

    // EVERSTAKE_POOLS is the definitive list — migration should only be offered to users
    // outside the Everstake ecosystem entirely, not between Everstake pools.
    if (EVERSTAKE_POOLS.includes(accountPoolId)) return true;

    return cardanoStakingPools?.some(pool => pool.id === accountPoolId) ?? false;
};

export const isCardanoStakedOutsideEverstake = (
    account: Account,
    cardanoStakingPools: AdaPools['pools'],
) => {
    if (!getCardanoAccountPoolId(account)) return false;

    return !isCardanoStakedWithEverstake(account, cardanoStakingPools);
};

export const isCardanoStakedWithFiveBinaries = (account: Account) => {
    const accountPoolId = getCardanoAccountPoolId(account);
    if (!accountPoolId) return false;

    return FIVE_BINARIES_POOLS.includes(accountPoolId);
};

export const poolBech32ToHex = (poolId: string): string => {
    const decoded = bech32.decode(poolId as `${string}1${string}`);
    const bytes = bech32.fromWords(decoded.words);

    return Buffer.from(bytes).toString('hex');
};

export const selectBestCardanoPool = (pools?: AdaPools['pools'], currentPoolId?: string | null) => {
    // An account already delegated to an Everstake pool must never be moved to another
    // pool, no matter which UI flow composes the delegation.
    if (
        currentPoolId &&
        (EVERSTAKE_POOLS.includes(currentPoolId) || pools?.some(pool => pool.id === currentPoolId))
    ) {
        return {
            hex: poolBech32ToHex(currentPoolId),
            bech32: currentPoolId,
        };
    }

    if (!pools || pools.length === 0) return CARDANO_EVERSTAKE_STAKING_POOL;

    // Sort client-side instead of relying on the API ordering contract; new stakes
    // always go to the least saturated pool.
    const [bestPool] = pools.toSorted((a, b) => a.saturation - b.saturation);

    if (!bestPool) return CARDANO_EVERSTAKE_STAKING_POOL;

    return {
        hex: poolBech32ToHex(bestPool.id),
        bech32: bestPool.id,
    };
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
