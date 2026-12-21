import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingAmount,
    type StakingFeeLevelLabel,
} from '@suite-common/earn-staking-common';
import {
    type EvmGasPrices,
    fromGwei,
    getEvmGasPrices,
} from '@trezor/network-ethereum-suite-common';

/** The fee level the user chose, resolved once for the device call and for the placeholder. */
export type EvmSelectedFee = {
    selectedGasLimit: string;
    /** The total the level was priced at, in wei. */
    fee: StakingAmount;
    /** In gwei, as the level carries them and Connect's sign transform takes them. */
    gasPrices: EvmGasPrices;
};

export const getEvmSelectedFee = (
    composedStep: ComposedStakingStep,
    feeLevel: StakingFeeLevelLabel,
): EvmSelectedFee => {
    const level = composedStep.feeLevels[feeLevel];

    if (level?.type !== 'final' || level.feePerUnit === null || level.feeLimit === null) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeLevelUnavailable);
    }

    return {
        selectedGasLimit: level.feeLimit,
        fee: level.fee,
        gasPrices: getEvmGasPrices({
            feePerUnit: level.feePerUnit,
            maxFeePerGas: level.extras.maxFeePerGas,
            maxPriorityFeePerGas: level.extras.maxPriorityFeePerGas,
        }),
    };
};

export type EvmHistoryGasPrices =
    | { gasPrice: string; maxFeePerGas: undefined; maxPriorityFeePerGas: undefined }
    | { gasPrice: undefined; maxFeePerGas: string; maxPriorityFeePerGas: string };

// The prices as a transaction in the history carries them: wei in decimal, the gas price or the
// EIP-1559 pair.
export const toEvmHistoryGasPrices = (gasPrices: EvmGasPrices): EvmHistoryGasPrices =>
    'gasPrice' in gasPrices
        ? {
              gasPrice: fromGwei(gasPrices.gasPrice).toWei(),
              maxFeePerGas: undefined,
              maxPriorityFeePerGas: undefined,
          }
        : {
              gasPrice: undefined,
              maxFeePerGas: fromGwei(gasPrices.maxFeePerGas).toWei(),
              maxPriorityFeePerGas: fromGwei(gasPrices.maxPriorityFeePerGas).toWei(),
          };
