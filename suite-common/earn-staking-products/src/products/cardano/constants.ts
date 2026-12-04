import { type StakingOperation, type StakingTransaction } from '@suite-common/earn-staking-common';

// Copied from wallet-constants; unstaking is immediate on chain, the legacy period is kept.
export const CARDANO_EPOCH_DAYS = 5;
// A delegation earns from the second epoch after the one it mines in, so its first reward comes
// after one to two epochs; the position dates its activation by the longer wait.
export const CARDANO_ACTIVATION_PERIOD_MAX_DAYS = 2 * CARDANO_EPOCH_DAYS;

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
