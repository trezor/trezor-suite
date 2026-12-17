import {
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
    type StakingAmount,
} from '@suite-common/earn-staking-common';
import { computeBandwidthFeeLevel } from '@trezor/network-tron/utils';
import { z } from '@trezor/zod';

import { toStakingAmount } from '../../utils/stakingAmounts';

const tronBandwidthSchema = z.number().int().nonnegative();

export const parseTronBandwidth = (bandwidth: unknown): number => {
    const parsed = tronBandwidthSchema.safeParse(bandwidth);

    if (!parsed.success) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed);
    }

    return parsed.data;
};

export type TronBandwidthFee = {
    /** The TRX burned for the bytes, in sun; zero while the account's bandwidth covers them. */
    fee: StakingAmount;
    feePerUnit: string;
};

type GetTronBandwidthFeeParams = {
    account: StakingAccount;
    bytes: number;
};

export const getTronBandwidthFee = ({
    account,
    bytes,
}: GetTronBandwidthFeeParams): TronBandwidthFee => {
    const resources = account.misc?.tronResources;

    const { feePerTx, feePerUnit } = computeBandwidthFeeLevel({
        availableStakedBandwidth: resources?.availableStakedBandwidth ?? 0,
        availableFreeBandwidth: resources?.availableFreeBandwidth ?? 0,
        bytes,
    });

    return { fee: toStakingAmount(feePerTx), feePerUnit };
};
