import {
    type ComposedStakingStep,
    StakingAdapterError,
    type StakingAmount,
    type StakingFeeLevelLabel,
} from '@suite-common/earn-staking-common';
import { type EvmSignTransactionFee, fromGwei } from '@trezor/network-ethereum-suite-common';

import { EVM_KIT_ERROR_CODES } from './types';

/** The fee level the user chose, resolved once for the device call and for the placeholder. */
export type EvmSelectedFee = {
    selectedGasLimit: string;
    /** The total the level was priced at, in wei. */
    fee: StakingAmount;
    /** In gwei, as the level carries them and Connect's sign transform takes them. */
    rates: EvmSignTransactionFee;
};

export const getEvmSelectedFee = (
    composedStep: ComposedStakingStep,
    feeLevel: StakingFeeLevelLabel,
): EvmSelectedFee => {
    const level = composedStep.feeLevels[feeLevel];

    if (level?.type !== 'final' || level.feePerUnit === null || level.feeLimit === null) {
        throw new StakingAdapterError(EVM_KIT_ERROR_CODES.feeLevelUnavailable);
    }

    return {
        selectedGasLimit: level.feeLimit,
        fee: level.fee,
        rates: {
            feePerUnit: level.feePerUnit,
            maxFeePerGas: level.extras.maxFeePerGas,
            maxPriorityFeePerGas: level.extras.maxPriorityFeePerGas,
        },
    };
};

export type EvmHistoryGasPrices =
    | { gasPrice: string; maxFeePerGas: undefined; maxPriorityFeePerGas: undefined }
    | { gasPrice: undefined; maxFeePerGas: string; maxPriorityFeePerGas: string };

// The prices as a transaction in the history carries them: wei in decimal, the gas price or the
// EIP-1559 pair, chosen by the same rule as the sign transform.
export const toEvmHistoryGasPrices = ({
    feePerUnit,
    maxFeePerGas,
    maxPriorityFeePerGas,
}: EvmSignTransactionFee): EvmHistoryGasPrices =>
    maxFeePerGas === undefined
        ? {
              gasPrice: fromGwei(feePerUnit).toWei(),
              maxFeePerGas: undefined,
              maxPriorityFeePerGas: undefined,
          }
        : {
              gasPrice: undefined,
              maxFeePerGas: fromGwei(maxFeePerGas).toWei(),
              maxPriorityFeePerGas: fromGwei(maxPriorityFeePerGas ?? '0').toWei(),
          };
