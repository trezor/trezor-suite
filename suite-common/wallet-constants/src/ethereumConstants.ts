import { BigNumber } from '@trezor/utils';

// Native balance kept aside so a follow-up transaction can still cover its fee. Staking reserves
// it for the exit fee and the yield flow falls back to it when no fee estimate is available, so it
// stays here rather than with the staking constants in @suite-common/wallet-core.
export const MIN_ETH_BALANCE_FOR_FEE_BUFFER = new BigNumber(0.005);

// The Everstake pool contracts by network: the pool, and the treasury it pays unstakes from and an
// instant stake into. The staking products and the legacy stake flow read them from here alone.
export const EVERSTAKE_ETHEREUM_POOL_ADDRESSES = {
    eth: {
        pool: '0xD523794C879D9eC028960a231F866758e405bE34',
        withdrawTreasury: '0x19449f0f696703Aa3b1485DfA2d855F33659397a',
    },
    thod: {
        pool: '0x7967AcFc9EB46cA2d20076B61B05e224F2d0B8b3',
        withdrawTreasury: '0xCDd543223b6ef6CE26E7f80F7837c5C1A88aF683',
    },
} as const;
