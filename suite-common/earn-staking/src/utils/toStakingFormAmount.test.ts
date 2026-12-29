import { asNetworkSymbol } from '@trezor/network-module-types';

import { toStakingFormAmount } from './toStakingFormAmount';

const eth = asNetworkSymbol('eth');
const sol = asNetworkSymbol('sol');

describe('toStakingFormAmount', () => {
    it('reads the amount of the input in the smallest unit of the network', () => {
        expect(toStakingFormAmount('1.5', eth)).toBe('1500000000000000000');
        expect(toStakingFormAmount('0.000000001', sol)).toBe('1');
    });

    it.each(['', '0', '-1', 'abc', '1.', '.', '1e3'])(
        'reads no amount from the input "%s"',
        value => {
            expect(toStakingFormAmount(value, eth)).toBeNull();
        },
    );

    it('reads no amount from an input the form has not set', () => {
        expect(toStakingFormAmount(undefined, eth)).toBeNull();
    });

    it('reads no amount finer than the smallest unit', () => {
        expect(toStakingFormAmount('0.0000000001', sol)).toBeNull();
    });
});
