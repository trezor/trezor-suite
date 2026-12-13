import { type StakingOperation } from '@suite-common/earn-staking-common';

export const ETHEREUM_EVERSTAKE_OPERATIONS_BY_METHOD_ID: Partial<Record<string, StakingOperation>> =
    {
        '0x3a29dbae': 'stake',
        '0x76ec871c': 'unstake',
        '0x33986ffa': 'withdraw',
    };

// A stake or an unstake usually consumes 97k to 425k gas but can take up to 1M, a claim 97k to
// 300k, so the estimate gets a reserve.
export const STAKE_GAS_LIMIT_RESERVE = 220_000;

// How many pending stakes an unstake may be filled from at once; both legacy paths passed five.
export const UNSTAKE_INTERCHANGES = 5;
