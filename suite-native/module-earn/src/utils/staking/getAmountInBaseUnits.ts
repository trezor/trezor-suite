import { asAmountUnit, unitsToSubunits } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

export const getAmountInBaseUnits = (amount: string, symbol: NetworkSymbol) =>
    unitsToSubunits({
        value: asAmountUnit(new BigNumber(amount)),
        symbol,
    }).toString();
