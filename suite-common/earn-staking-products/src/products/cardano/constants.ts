import {
    type StakingOperation,
    type StakingProviderId,
    type StakingTransaction,
} from '@suite-common/earn-staking-common';

import { EVERSTAKE_CARDANO_DREP_ID, everstakeProvider } from '../../providers/everstake';

// Copied from wallet-constants; unstaking is immediate on chain, the legacy period is kept.
export const CARDANO_EPOCH_DAYS = 5;
// A delegation earns from the second epoch after the one it confirms in, so its first reward comes
// after one to two epochs; the position dates its activation by the longer wait.
export const CARDANO_ACTIVATION_PERIOD_MAX_DAYS = 2 * CARDANO_EPOCH_DAYS;

// The DReps the providers run, by the canonical id, so a vote for one names the provider.
export const CARDANO_DREP_PROVIDER_IDS: Readonly<Partial<Record<string, StakingProviderId>>> = {
    [EVERSTAKE_CARDANO_DREP_ID]: everstakeProvider.id,
};

type CardanoStakingSubtype = NonNullable<
    NonNullable<StakingTransaction['cardanoSpecific']>['subtype']
>;

export const CARDANO_STAKING_OPERATIONS_BY_SUBTYPE: Record<
    CardanoStakingSubtype,
    StakingOperation
> = {
    stake_registration: 'stake',
    stake_delegation: 'stake',
    stake_deregistration: 'unstake',
    withdrawal: 'claim',
    governance_delegation: 'vote',
};
