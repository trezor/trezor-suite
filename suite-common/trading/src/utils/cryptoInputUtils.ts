import {
    asAmountSubunit,
    asAmountUnit,
    subunitsToUnits,
    unitsToSubunits,
} from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

export type CryptoInputUnit = {
    isAmountInSats: boolean;
    decimals: number;
};

type CryptoInputParams = CryptoInputUnit & {
    value: string;
};

export const convertCryptoAmountUnit = (
    amount: BigNumber,
    { isAmountInSats, decimals }: CryptoInputUnit,
): BigNumber =>
    isAmountInSats
        ? unitsToSubunits({ value: asAmountUnit(amount), decimals })
        : subunitsToUnits({ value: asAmountSubunit(amount), decimals });

export const convertCryptoInputUnit = (value: string, unit: CryptoInputUnit): string => {
    const amount = new BigNumber(value);

    if (!amount.isFinite()) {
        return value;
    }

    return convertCryptoAmountUnit(amount, unit)
        .decimalPlaces(unit.isAmountInSats ? 0 : unit.decimals, BigNumber.ROUND_DOWN)
        .toFixed();
};

export const cryptoInputToUnits = ({
    value,
    isAmountInSats,
    decimals,
}: CryptoInputParams): string =>
    value && isAmountInSats
        ? subunitsToUnits({ value: asAmountSubunit(new BigNumber(value)), decimals }).toFixed()
        : value;

export const unitsToCryptoInput = ({
    value,
    isAmountInSats,
    decimals,
}: CryptoInputParams): string =>
    value && isAmountInSats
        ? unitsToSubunits({ value: asAmountUnit(new BigNumber(value)), decimals }).toFixed()
        : value;
