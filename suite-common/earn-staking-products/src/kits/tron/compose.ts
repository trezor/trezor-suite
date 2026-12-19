import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
    type StakingAmount,
    type StakingFeeLevel,
    type StakingStepOutput,
} from '@suite-common/earn-staking-common';
import { COMMON_PRECOMPOSE_ERRORS } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import {
    TRON_DUMMY_BLOCK_HASH,
    TRON_DUMMY_BLOCK_HEIGHT,
    TRON_TX_VALIDITY_MS,
} from '@trezor/network-tron/constants';
import { computeBandwidthFeeLevel } from '@trezor/network-tron/utils';
import { type TronStakingContract, networkConfigBySymbol } from '@trezor/network-tron-suite-common';
import { BigNumber, getOwnValue } from '@trezor/utils';
import { z } from '@trezor/zod';

import { type TronKitConnectDep, tronUnsignedTxSchema } from './types';
import { toStakingAmount } from '../../utils/stakingAmounts';

const tronBandwidthSchema = z.number().int().nonnegative();

const getTronDisplaySymbol = (networkSymbol: NetworkSymbol): string => {
    const config = getOwnValue(networkConfigBySymbol, networkSymbol);

    if (config === undefined) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unsupportedNetwork);
    }

    return config.displaySymbol;
};

export type ComposeTronContractParams = {
    account: StakingAccount;
    contract: TronStakingContract;
    outputs: readonly StakingStepOutput[];
    spentFromBalance: StakingAmount;
};

// The bandwidth is priced on the dummy block: the bytes of the contract do
// not depend on the block, and the real one is read when the step is signed.
export const composeTronContract = async (
    { account, contract, outputs, spentFromBalance }: ComposeTronContractParams,
    deps: TronKitConnectDep,
): Promise<ComposedStakingStep> => {
    const composed = await deps.getTrezorConnect().tronComposeTransaction({
        contract,
        blockHash: TRON_DUMMY_BLOCK_HASH,
        blockHeight: TRON_DUMMY_BLOCK_HEIGHT,
    });

    if (!composed.success) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.composeFailed);
    }

    const bandwidth = tronBandwidthSchema.safeParse(composed.payload.bandwidth);

    if (!bandwidth.success) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed);
    }

    const resources = account.misc?.tronResources;

    const bandwidthFee = computeBandwidthFeeLevel({
        availableStakedBandwidth: resources?.availableStakedBandwidth ?? 0,
        availableFreeBandwidth: resources?.availableFreeBandwidth ?? 0,
        bytes: bandwidth.data,
    });

    const fee = toStakingAmount(bandwidthFee.feePerTx);
    const totalSpent = toStakingAmount(new BigNumber(spentFromBalance).plus(fee));

    // One rule for every contract: the balance pays the fee and what the contract freezes.
    if (new BigNumber(totalSpent).gt(account.availableBalance)) {
        const level: StakingFeeLevel = {
            type: 'error',
            error: COMMON_PRECOMPOSE_ERRORS.AMOUNT_NOT_ENOUGH_CURRENCY_FEE,
            errorMessage: {
                id: COMMON_PRECOMPOSE_ERRORS.AMOUNT_NOT_ENOUGH_CURRENCY_FEE,
                values: { networkDisplaySymbol: getTronDisplaySymbol(account.symbol) },
            },
            fee,
        };

        return { feeLevels: { normal: level }, outputs, unsignedTx: null, validityMs: null };
    }

    const level: StakingFeeLevel = {
        type: 'final',
        fee,
        totalSpent,
        feePerUnit: bandwidthFee.feePerUnit,
        feeLimit: null,
        max: null,
        extras: { bytes: bandwidth.data },
    };

    const unsignedTx = tronUnsignedTxSchema.parse({ contract, bandwidth: bandwidth.data });

    return { feeLevels: { normal: level }, outputs, unsignedTx, validityMs: TRON_TX_VALIDITY_MS };
};
