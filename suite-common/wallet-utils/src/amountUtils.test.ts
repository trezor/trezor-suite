import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { asAmountSubunit, asAmountUnit } from './AmountTypes';
import { getAmountAfterSlippage, subunitsToUnits, unitsToSubunits } from './amountUtils';

const btcSymbol = asNetworkSymbol('btc');

describe(subunitsToUnits.name, () => {
    it('converts Sats->BTC', () => {
        expect(
            subunitsToUnits({
                value: asAmountSubunit(new BigNumber(1)),
                symbol: btcSymbol,
            }).toString(),
        ).toEqual('0.00000001');
    });
});

describe(unitsToSubunits.name, () => {
    it('converts BTC->Sats', () => {
        const btcSymbolResult = unitsToSubunits({
            value: asAmountUnit(new BigNumber(1)),
            symbol: btcSymbol,
        });
        expect(btcSymbolResult.toString()).toEqual(String(100_000_000));

        const decimalsResult = unitsToSubunits({
            value: asAmountUnit(new BigNumber(1)),
            decimals: 2,
        });
        expect(decimalsResult.toString()).toEqual('100');
    });
});

describe(getAmountAfterSlippage.name, () => {
    it.each([
        ['1', '0', '1'],
        ['1', '5', '0.95'],
        ['1000', '0.1', '999'],
    ])('reduces %s by %s %%', (amount, slippage, expected) => {
        expect(getAmountAfterSlippage({ amount, slippage }).toString()).toBe(expected);
    });
});
