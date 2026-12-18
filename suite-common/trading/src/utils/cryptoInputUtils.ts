import {
    asAmountSubunit,
    asAmountUnit,
    subunitsToUnits,
    unitsToSubunits,
} from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

type CryptoInputToUnitsParams = {
    value: string;
    isAmountInSats: boolean;
    decimals: number;
};

export const cryptoInputToUnits = ({
    value,
    isAmountInSats,
    decimals,
}: CryptoInputToUnitsParams): string =>
    value && isAmountInSats
        ? subunitsToUnits({ value: asAmountSubunit(new BigNumber(value)), decimals }).toFixed()
        : value;

type UnitsToCryptoInputParams = {
    value: string;
    isAmountInSats: boolean;
    decimals: number;
};

export const unitsToCryptoInput = ({
    value,
    isAmountInSats,
    decimals,
}: UnitsToCryptoInputParams): string =>
    value && isAmountInSats
        ? unitsToSubunits({ value: asAmountUnit(new BigNumber(value)), decimals }).toFixed()
        : value;
