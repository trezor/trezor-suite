import { TRON_BANDWIDTH_SUN_PRICE, TRON_CREATE_ACCOUNT_FEE_SUN } from '../constants';

export type TronBandwidthFeeLevel = {
    /** The TRX burned for the bandwidth, in sun; zero when the account's bandwidth covers it. */
    feePerTx: string;
    feePerUnit: string;
};

type ComputeBandwidthFeeLevelParams = {
    availableStakedBandwidth: number;
    availableFreeBandwidth: number;
    bytes: number;
    isNewAccount?: boolean;
};

// The network refuses the free daily bandwidth for a transfer that activates its
// recipient and burns the flat create-account fee instead of the per-byte price.
export const computeBandwidthFeeLevel = ({
    availableStakedBandwidth,
    availableFreeBandwidth,
    bytes,
    isNewAccount = false,
}: ComputeBandwidthFeeLevelParams): TronBandwidthFeeLevel => {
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
