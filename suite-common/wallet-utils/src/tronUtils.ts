import { type ResponseTypes, type TronAccountExtraData } from '@trezor/blockchain-link-types';
import { type GeneralPrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import {
    TRON_BANDWIDTH_SUN_PRICE,
    TRON_CREATE_ACCOUNT_FEE_SUN,
} from '@trezor/network-tron/constants';
import { BigNumber, type BigNumberValue } from '@trezor/utils';

import { asAmountSubunit } from './AmountTypes';
import { subunitsToUnits } from './amountUtils';

export type TronFeeLevel = ResponseTypes.EstimateFee['payload'][number];
type ComputeBandwidthFeeLevelParams = {
    availableStakedBandwidth: number;
    availableFreeBandwidth: number;
    bytes: number;
    isNewAccount?: boolean;
};

export const computeBandwidthFeeLevel = ({
    availableStakedBandwidth,
    availableFreeBandwidth,
    bytes,
    isNewAccount = false,
}: ComputeBandwidthFeeLevelParams): TronFeeLevel => {
    if (isNewAccount) {
        const feeInSun = availableStakedBandwidth < bytes ? TRON_CREATE_ACCOUNT_FEE_SUN : 0;

        return {
            feePerTx: String(feeInSun),
            feePerUnit: String(TRON_BANDWIDTH_SUN_PRICE),
        };
    }

    const availableBandwidth = Math.max(availableStakedBandwidth, availableFreeBandwidth);
    const feeInSun = availableBandwidth < bytes ? bytes * TRON_BANDWIDTH_SUN_PRICE : 0;

    return {
        feePerTx: String(feeInSun),
        feePerUnit: String(TRON_BANDWIDTH_SUN_PRICE),
    };
};

export type TronFeeBreakdown = {
    burnedFeeSun: BigNumber;
    trxBurned: BigNumber;
    coveredEnergy: BigNumber;
    coveredBandwidth: BigNumber;
    isAccountActivation: boolean;
};

export const isTronAccountActivation = (tx: GeneralPrecomposedTransaction | undefined) =>
    !!tx && 'accountActivationFee' in tx && !!tx.accountActivationFee;

const toTrx = (sun: BigNumber, symbol: NetworkSymbol) =>
    new BigNumber(subunitsToUnits({ value: asAmountSubunit(sun), symbol }));

type CalculateTronContractCallBurnParams = {
    energyCostSun: BigNumberValue;
    energyPrice: BigNumberValue;
    bytes: number;
    memoFeeSun: BigNumberValue;
    tronResources: TronAccountExtraData | undefined;
};

export const calculateTronContractCallBurnSun = ({
    energyCostSun,
    energyPrice,
    bytes,
    memoFeeSun,
    tronResources,
}: CalculateTronContractCallBurnParams) => {
    const availableBandwidth = Math.max(
        tronResources?.availableStakedBandwidth ?? 0,
        tronResources?.availableFreeBandwidth ?? 0,
    );
    const bandwidthBurnSun = availableBandwidth >= bytes ? 0 : bytes * TRON_BANDWIDTH_SUN_PRICE;
    const coveredEnergySun = new BigNumber(tronResources?.availableEnergy ?? 0).multipliedBy(
        energyPrice,
    );
    const energyBurnSun = BigNumber.max(new BigNumber(energyCostSun).minus(coveredEnergySun), 0);

    return energyBurnSun.plus(bandwidthBurnSun).plus(memoFeeSun);
};

export const calculateTronFeeBreakdown = (
    tx: GeneralPrecomposedTransaction | undefined,
    tronResources: TronAccountExtraData | undefined,
    symbol: NetworkSymbol,
    feeLimitSunOverride?: string,
): TronFeeBreakdown | null => {
    if (!tx || tx.type === 'error' || !('bytes' in tx)) return null;

    const availableStakedBandwidth = tronResources?.availableStakedBandwidth ?? 0;
    const availableFreeBandwidth = tronResources?.availableFreeBandwidth ?? 0;
    const availableEnergy = tronResources?.availableEnergy ?? 0;
    const energyConsumed = 'energyConsumed' in tx ? (tx.energyConsumed ?? 0) : 0;
    const bandwidthBytes = tx.bytes ?? 0;

    const isAccountActivation = isTronAccountActivation(tx);
    const isBandwidthCovered = isAccountActivation
        ? availableStakedBandwidth >= bandwidthBytes
        : Math.max(availableStakedBandwidth, availableFreeBandwidth) >= bandwidthBytes;
    const coveredBandwidth = new BigNumber(isBandwidthCovered ? bandwidthBytes : 0);
    const coveredEnergy = new BigNumber(Math.min(availableEnergy, energyConsumed));

    const isContractCall = 'feeLimit' in tx && tx.feeLimit !== undefined;

    if (!isContractCall) {
        const burnedFeeSun = new BigNumber(tx.fee);

        return {
            burnedFeeSun,
            trxBurned: toTrx(burnedFeeSun, symbol),
            coveredEnergy,
            coveredBandwidth,
            isAccountActivation,
        };
    }

    const energyPrice = tx.feePerByte ?? '0';
    const burnedFeeSun = calculateTronContractCallBurnSun({
        energyCostSun:
            feeLimitSunOverride ?? new BigNumber(energyConsumed).multipliedBy(energyPrice),
        energyPrice,
        bytes: bandwidthBytes,
        memoFeeSun: ('memoFee' in tx && tx.memoFee) || 0,
        tronResources,
    });

    return {
        burnedFeeSun,
        trxBurned: toTrx(burnedFeeSun, symbol),
        coveredEnergy,
        coveredBandwidth,
        isAccountActivation,
    };
};
