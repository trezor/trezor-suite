import { type StakingOperation } from '@suite-common/earn-staking-common';
import { typedObjectEntries, typedObjectFromEntries } from '@trezor/utils';

import { type SolanaStepPayload } from './types';
import { type SolanaStakeOperation } from '../../kits/solana/types';

// The legacy SOLANA_EPOCH_DAYS: delegating and deactivating both take one epoch, counted as one day.
export const SOLANA_EPOCH_DAYS = 1;

// The stake operation the backend names a step's transaction with: a withdrawal is a claim.
export const SOLANA_STAKE_OPERATION_BY_STEP_KIND = {
    stake: 'stake',
    unstake: 'unstake',
    withdraw: 'claim',
} as const satisfies Record<SolanaStepPayload['kind'], SolanaStakeOperation>;

export const SOLANA_STAKING_OPERATIONS_BY_STAKE_TYPE: Partial<
    Record<SolanaStakeOperation, StakingOperation>
> = typedObjectFromEntries(
    typedObjectEntries(SOLANA_STAKE_OPERATION_BY_STEP_KIND).map(
        ([operation, stakeOperation]) => [stakeOperation, operation] as const,
    ),
);
