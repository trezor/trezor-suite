import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
    type StakingCustomFee,
    type StakingErrorFeeLevel,
    type StakingFeeInfo,
    type StakingFeeLevel,
    type StakingFeeLevelExtras,
    type StakingFeeLevelLabel,
    type StakingFeeLevels,
    type StakingNetworkFeeLevel,
    stakingFeeLimitSchema,
} from '@suite-common/earn-staking-common';
import { asCoinSymbol } from '@trezor/connect-common';
import { GWEI_DECIMALS, fromGwei, fromWei } from '@trezor/network-ethereum-suite-common';
import { COMMON_PRECOMPOSE_ERRORS } from '@trezor/network-module-suite-common-types';
import { BigNumber, typedObjectFromEntries } from '@trezor/utils';

import { getEvmNetwork } from './network';
import { type EvmContractCall, type EvmKitBlockchainDep, type EvmUnsignedTx } from './types';
import { toStakingAmount } from '../../utils/stakingAmounts';
import { getInsufficientBalanceFeeLevel } from '../feeLevels';

// The encoder's calldata, or the refusal when it did not accept the arguments.
export const getValidCalldata = (result: { isValid: boolean; data: string | null }): string => {
    if (!result.isValid || result.data === null) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.calldataInvalid);
    }

    return result.data;
};

export type ComposeEvmContractCallParams = {
    account: StakingAccount;
    call: EvmContractCall;
    feeInfo: StakingFeeInfo;
    customFee: StakingCustomFee | null;
    gasLimitReserve: number;
};

// A network level, or the custom one the user's fee makes, before it is priced.
type FeeLevelInput = Omit<StakingNetworkFeeLevel, 'label'> & {
    label: StakingFeeLevelLabel;
    feeLimit: string;
};

type GetFeeLevelInputsParams = {
    feeInfo: StakingFeeInfo;
    customFee: StakingCustomFee | null;
    gasLimitWithReserve: string;
};

// The network's levels pay the estimated gas limit;
// a custom level keeps the limit it was given.
const getFeeLevelInputs = ({
    feeInfo,
    customFee,
    gasLimitWithReserve,
}: GetFeeLevelInputsParams): FeeLevelInput[] => {
    const networkLevels = feeInfo.levels.map(level => ({
        ...level,
        feeLimit: gasLimitWithReserve,
    }));

    if (customFee === null) {
        return networkLevels;
    }

    const customLevel = {
        label: 'custom',
        ...customFee,
        feeLimit: customFee.feeLimit ?? gasLimitWithReserve,
    } satisfies FeeLevelInput;

    return [...networkLevels, customLevel];
};

const fitsGweiPrecision = (rate: string | undefined): boolean =>
    rate === undefined || (new BigNumber(rate).decimalPlaces() ?? 0) <= GWEI_DECIMALS;

// The reasons the forms validate a custom fee with, shared so both platforms have copy for them.
type CustomLevelError = (typeof COMMON_PRECOMPOSE_ERRORS)[
    | 'AMOUNT_IS_NOT_IN_RANGE_DECIMALS'
    | 'CUSTOM_PRIORITY_HIGHER_THAN_MAX'
    | 'CUSTOM_FEE_LIMIT_BELOW_RECOMMENDED'];

type CustomLevelErrorMessage = { id: CustomLevelError; values?: Record<string, string> };

const refuseCustomLevel = (errorMessage: CustomLevelErrorMessage): StakingErrorFeeLevel => ({
    type: 'error',
    error: errorMessage.id,
    errorMessage,
});

const getCustomFeeLevelError = (
    level: FeeLevelInput,
    gasLimitWithReserve: string,
): StakingErrorFeeLevel | null => {
    const { feePerUnit, maxFeePerGas, maxPriorityFeePerGas, feeLimit } = level;

    if (![feePerUnit, maxFeePerGas, maxPriorityFeePerGas].every(fitsGweiPrecision)) {
        return refuseCustomLevel({
            id: COMMON_PRECOMPOSE_ERRORS.AMOUNT_IS_NOT_IN_RANGE_DECIMALS,
            values: { decimals: String(GWEI_DECIMALS) },
        });
    }

    if (
        maxFeePerGas !== undefined &&
        maxPriorityFeePerGas !== undefined &&
        new BigNumber(maxPriorityFeePerGas).gt(maxFeePerGas)
    ) {
        return refuseCustomLevel({ id: COMMON_PRECOMPOSE_ERRORS.CUSTOM_PRIORITY_HIGHER_THAN_MAX });
    }

    if (new BigNumber(feeLimit).lt(gasLimitWithReserve)) {
        return refuseCustomLevel({
            id: COMMON_PRECOMPOSE_ERRORS.CUSTOM_FEE_LIMIT_BELOW_RECOMMENDED,
        });
    }

    return null;
};

type PriceLevelParams = {
    level: FeeLevelInput;
    call: EvmContractCall;
    availableBalance: string;
    gasLimitWithReserve: string;
    networkDisplaySymbol: string;
};

const priceLevel = ({
    level,
    call,
    availableBalance,
    gasLimitWithReserve,
    networkDisplaySymbol,
}: PriceLevelParams): StakingFeeLevel => {
    const customLevelError =
        level.label === 'custom' ? getCustomFeeLevelError(level, gasLimitWithReserve) : null;

    if (customLevelError !== null) {
        return customLevelError;
    }

    const fee = fromGwei(level.maxFeePerGas ?? level.feePerUnit)
        .toWei('bignumber')
        .times(level.feeLimit);

    const totalSpent = fee.plus(call.value);

    if (totalSpent.gt(availableBalance)) {
        return getInsufficientBalanceFeeLevel({ networkDisplaySymbol, fee: toStakingAmount(fee) });
    }

    const extras: StakingFeeLevelExtras = {
        estimatedFeeLimit: gasLimitWithReserve,
        ...(level.maxFeePerGas === undefined ? {} : { maxFeePerGas: level.maxFeePerGas }),
        ...(level.maxPriorityFeePerGas === undefined
            ? {}
            : { maxPriorityFeePerGas: level.maxPriorityFeePerGas }),
    };

    return {
        type: 'final',
        fee: toStakingAmount(fee),
        totalSpent: toStakingAmount(totalSpent),
        feePerUnit: level.feePerUnit,
        feeLimit: level.feeLimit,
        max: null,
        extras,
    };
};

export const composeEvmContractCall = async (
    { account, call, feeInfo, customFee, gasLimitReserve }: ComposeEvmContractCallParams,
    deps: EvmKitBlockchainDep,
): Promise<ComposedStakingStep> => {
    const { chainId, displaySymbol } = getEvmNetwork(account.symbol);

    // Every composed step needs a normal level; without the network's normal fee level there is nothing
    // to price it at, so the form shows the failure with a retry instead of an empty picker.
    if (!feeInfo.levels.some(level => level.label === 'normal')) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.networkFeeLevelsUnavailable);
    }

    const estimate = await deps.getTrezorBlockchain().estimateFee({
        coin: asCoinSymbol(account.symbol),
        identity: account.deviceState,
        request: {
            blocks: [2],
            specific: {
                from: account.descriptor,
                to: call.to,
                value: fromWei(call.value).toWei('hex'),
                data: call.data,
            },
        },
    });

    const estimatedGas = stakingFeeLimitSchema.safeParse(
        estimate.success ? estimate.payload.levels[0]?.feeLimit : undefined,
    );

    if (!estimatedGas.success) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed);
    }

    const gasLimitWithReserve = new BigNumber(estimatedGas.data).plus(gasLimitReserve).toFixed();

    const feeLevels: StakingFeeLevels = typedObjectFromEntries(
        getFeeLevelInputs({ feeInfo, customFee, gasLimitWithReserve }).map(level => [
            level.label,
            priceLevel({
                level,
                call,
                availableBalance: account.availableBalance,
                gasLimitWithReserve,
                networkDisplaySymbol: displaySymbol,
            }),
        ]),
    );

    const unsignedTx = {
        to: call.to,
        data: call.data,
        value: call.value,
        chainId,
    } satisfies EvmUnsignedTx;

    return {
        feeLevels,
        outputs: [{ address: call.to, amount: call.value }],
        unsignedTx,
        validityMs: null,
    };
};
