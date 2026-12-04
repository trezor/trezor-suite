import {
    STAKING_OPERATIONS,
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
    StakingAmount,
} from '@suite-common/earn-staking-common';
import { mockStakingAccount, mockStakingPosition } from '@suite-common/earn-staking-common/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getSolanaExternalNativeProductAmountBounds } from './amountBounds';

const SOL = '000000000';

const account = mockStakingAccount({ symbol: asNetworkSymbol('sol') });

const position = mockStakingPosition({
    balances: {
        staked: StakingAmount.orThrow(`5${SOL}`),
        pending: StakingAmount.orThrow('0'),
        unstaking: StakingAmount.orThrow('0'),
        withdrawable: StakingAmount.orThrow(`15${SOL.slice(1)}`),
        rewards: StakingAmount.orThrow('0'),
    },
});

describe('getSolanaExternalNativeProductAmountBounds', () => {
    it.each(STAKING_OPERATIONS)('does not support %s', operation => {
        expect(() =>
            getSolanaExternalNativeProductAmountBounds({
                account,
                position,
                operation,
                options: {},
            }),
        ).toThrow(new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported));
    });
});
