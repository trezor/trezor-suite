import { asNetworkSymbol } from '@trezor/network-module-types';

import { isNetworkFeeAboveAmount } from './isNetworkFeeAboveAmount';

const networkSymbol = asNetworkSymbol('eth');
// 21000 gas × 1 gwei.
const CHEAP_FEE_WEI = '21000000000000';
// 0.005 ETH.
const EXPENSIVE_FEE_WEI = '5000000000000000';

describe('isNetworkFeeAboveAmount', () => {
    it.each([
        { name: 'a fee below the amount', amount: '0.003', feeInBaseUnits: CHEAP_FEE_WEI },
        { name: 'a fee equal to the amount', amount: '0.005', feeInBaseUnits: EXPENSIVE_FEE_WEI },
        { name: 'no composed fee', amount: '0.003', feeInBaseUnits: null },
        { name: 'an empty amount', amount: '', feeInBaseUnits: EXPENSIVE_FEE_WEI },
        { name: 'a zero amount', amount: '0', feeInBaseUnits: EXPENSIVE_FEE_WEI },
        { name: 'a non-numeric amount', amount: 'abc', feeInBaseUnits: EXPENSIVE_FEE_WEI },
    ])('is false for $name', ({ amount, feeInBaseUnits }) => {
        expect(isNetworkFeeAboveAmount({ amount, feeInBaseUnits, networkSymbol })).toBe(false);
    });

    it('is true when the fee is above the amount', () => {
        expect(
            isNetworkFeeAboveAmount({
                amount: '0.003',
                feeInBaseUnits: EXPENSIVE_FEE_WEI,
                networkSymbol,
            }),
        ).toBe(true);
    });

    it('converts the fee by the decimals of the network', () => {
        const solFeeAboveOneSol = { amount: '1', feeInBaseUnits: '1000000001' };
        const solFeeBelowOneSol = { amount: '1', feeInBaseUnits: '5000' };

        expect(
            isNetworkFeeAboveAmount({
                ...solFeeAboveOneSol,
                networkSymbol: asNetworkSymbol('sol'),
            }),
        ).toBe(true);
        expect(
            isNetworkFeeAboveAmount({
                ...solFeeBelowOneSol,
                networkSymbol: asNetworkSymbol('sol'),
            }),
        ).toBe(false);
    });
});
