import { asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

export type IsNetworkFeeAboveAmountParams = {
    amount: string;
    feeInBaseUnits: string | null;
    networkSymbol: NetworkSymbol;
};

// Both values are in the network's native coin, so no fiat rate is needed to compare them.
export const isNetworkFeeAboveAmount = ({
    amount,
    feeInBaseUnits,
    networkSymbol,
}: IsNetworkFeeAboveAmountParams): boolean => {
    if (!feeInBaseUnits) return false;

    const amountInUnits = new BigNumber(amount);
    if (!amountInUnits.isFinite() || amountInUnits.lte(0)) return false;

    const feeInUnits = subunitsToUnits({
        value: asAmountSubunit(new BigNumber(feeInBaseUnits)),
        symbol: networkSymbol,
    });

    return feeInUnits.gt(amountInUnits);
};
