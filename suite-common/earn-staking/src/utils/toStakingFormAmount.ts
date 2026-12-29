import { type StakingAmount, stakingAmountSchema } from '@suite-common/earn-staking-common';
import { getAccountDecimals } from '@suite-common/wallet-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

const DECIMAL_AMOUNT = /^\d+(\.\d+)?$/;

export const toStakingFormAmount = (
    value: string | undefined,
    networkSymbol: NetworkSymbol,
): StakingAmount | null => {
    const decimals = getAccountDecimals(networkSymbol);

    if (value === undefined || decimals === undefined || !DECIMAL_AMOUNT.test(value)) {
        return null;
    }

    const amount = new BigNumber(value).shiftedBy(decimals);

    if (!amount.isInteger() || !amount.gt(0)) {
        return null;
    }

    return stakingAmountSchema.parse(amount.toFixed());
};
