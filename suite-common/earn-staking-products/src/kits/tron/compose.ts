import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
    type StakingAmount,
    type StakingFeeLevel,
    type StakingStepOutput,
} from '@suite-common/earn-staking-common';
import type { NetworkSymbol } from '@trezor/network-module-types';
import {
    TRON_DUMMY_BLOCK_HASH,
    TRON_DUMMY_BLOCK_HEIGHT,
    TRON_TX_VALIDITY_MS,
} from '@trezor/network-tron/constants';
import { type TronStakingContract, networkConfigBySymbol } from '@trezor/network-tron-suite-common';
import { BigNumber, getOwnValue } from '@trezor/utils';

import { getTronBandwidthFee, parseTronBandwidth } from './fee';
import { type TronKitConnectDep, tronUnsignedTxSchema } from './types';
import { toStakingAmount } from '../../utils/stakingAmounts';
import { getInsufficientBalanceFeeLevel } from '../feeLevels';

type TronNetworkConfig = (typeof networkConfigBySymbol)[keyof typeof networkConfigBySymbol];

export const getTronNetworkConfig = (networkSymbol: NetworkSymbol): TronNetworkConfig => {
    const config = getOwnValue(networkConfigBySymbol, networkSymbol);

    if (config === undefined) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unsupportedNetwork);
    }

    return config;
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

    const bandwidth = parseTronBandwidth(composed.payload.bandwidth);
    const { fee, feePerUnit } = getTronBandwidthFee({ account, bytes: bandwidth });
    const totalSpent = toStakingAmount(new BigNumber(spentFromBalance).plus(fee));

    // One rule for every contract: the balance pays the fee and what the contract freezes.
    if (new BigNumber(totalSpent).gt(account.availableBalance)) {
        const level = getInsufficientBalanceFeeLevel({
            networkDisplaySymbol: getTronNetworkConfig(account.symbol).displaySymbol,
            fee,
        });

        return { feeLevels: { normal: level }, outputs, unsignedTx: null, validityMs: null };
    }

    const level: StakingFeeLevel = {
        type: 'final',
        fee,
        totalSpent,
        feePerUnit,
        feeLimit: null,
        max: null,
        extras: { bytes: bandwidth },
    };

    const unsignedTx = tronUnsignedTxSchema.parse({ contract, bandwidth });

    return { feeLevels: { normal: level }, outputs, unsignedTx, validityMs: TRON_TX_VALIDITY_MS };
};
