import { stakingAmountSchema, stakingProductLimitsSchema } from '@suite-common/earn-staking-common';

import { ZERO_STAKING_AMOUNT, sumStakingAmounts } from '../../../utils/stakingAmounts';

// Copied from @trezor/network-solana constants/staking.ts in lamports, so the staking
// packages own every staking value; the originals stay until the legacy cleanup.
const MIN_STAKE_AMOUNT = stakingAmountSchema.parse('1000000000');
const MIN_WITHDRAWAL_AMOUNT = stakingAmountSchema.parse('20000000');

export const SOLANA_EVERSTAKE_NATIVE_PRODUCT_LIMITS = stakingProductLimitsSchema.parse({
    minStakeAmount: MIN_STAKE_AMOUNT,
    maxStakeAmount: '10000000000000000',
    minWithdrawalAmount: MIN_WITHDRAWAL_AMOUNT,
    feeBufferBalance: '5000000',
    minBalanceForStaking: sumStakingAmounts([MIN_STAKE_AMOUNT, MIN_WITHDRAWAL_AMOUNT]),
    minStakeAmountForDashboard: MIN_STAKE_AMOUNT,
    registrationDeposit: ZERO_STAKING_AMOUNT,
});
