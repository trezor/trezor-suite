import { type StakingProductLimits, stakingAmountSchema } from '@suite-common/earn-staking-common';
import { BigNumber } from '@trezor/utils';

import { CARDANO_EVERSTAKE_NATIVE_PRODUCT_LIMITS } from './cardano/everstake-native/limits';
import { CARDANO_EXTERNAL_NATIVE_PRODUCT_LIMITS } from './cardano/external-native/limits';
import { CARDANO_FIVEBINARIES_NATIVE_PRODUCT_LIMITS } from './cardano/fivebinaries-native/limits';
import { createEthereumEverstakePooledProductLimits } from './ethereum/everstake-pooled/limits';
import { SOLANA_EVERSTAKE_NATIVE_PRODUCT_LIMITS } from './solana/everstake-native/limits';
import { SOLANA_EXTERNAL_NATIVE_PRODUCT_LIMITS } from './solana/external-native/limits';
import { TRON_NATIVE_PRODUCT_LIMITS } from './tron/native/limits';

const PRODUCT_LIMITS: [string, StakingProductLimits][] = [
    ['cardano everstake-native', CARDANO_EVERSTAKE_NATIVE_PRODUCT_LIMITS],
    ['cardano external-native', CARDANO_EXTERNAL_NATIVE_PRODUCT_LIMITS],
    ['cardano fivebinaries-native', CARDANO_FIVEBINARIES_NATIVE_PRODUCT_LIMITS],
    [
        'ethereum everstake-pooled',
        createEthereumEverstakePooledProductLimits({
            poolAddress: '0xD523794C879D9eC028960a231F866758e405bE34',
            withdrawTreasuryAddress: '0x19449f0f696703Aa3b1485DfA2d855F33659397a',
            minStakeAmount: stakingAmountSchema.parse('100000000000000000'),
        }),
    ],
    ['solana everstake-native', SOLANA_EVERSTAKE_NATIVE_PRODUCT_LIMITS],
    ['solana external-native', SOLANA_EXTERNAL_NATIVE_PRODUCT_LIMITS],
    ['tron native', TRON_NATIVE_PRODUCT_LIMITS],
];

// The staking detail tells the account it needs the minimum stake plus what it keeps for network
// fees, taking the fee part as the remainder of minBalanceForStaking. That label holds only while
// the remainder is the withdrawal reserve getMaxStakeAmount leaves on the account.
describe('product limits', () => {
    it.each(PRODUCT_LIMITS)(
        '%s needs the minimum stake and the withdrawal reserve, nothing else',
        (_productName, limits) => {
            expect(limits.minBalanceForStaking).toBe(
                new BigNumber(limits.minStakeAmount).plus(limits.minWithdrawalAmount).toFixed(),
            );
        },
    );
});
