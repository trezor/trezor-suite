import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { formatCoinBalance, isAccountBelowReserve } from './balanceUtils';

describe('an account below the reserve', () => {
    it.each([
        { balance: '99', isBelow: true },
        { balance: '100', isBelow: false },
    ])(
        'Stellar balance $balance against a reserve of 100 is below: $isBelow',
        ({ balance, isBelow }) => {
            const account = mockWalletAccount(
                { symbol: asNetworkSymbol('xlm'), balance },
                { misc: { reserve: '100' } },
            );

            expect(isAccountBelowReserve(account)).toBe(isBelow);
        },
    );

    it('never applies to a network without a reserve', () => {
        expect(
            isAccountBelowReserve(
                mockWalletAccount({ symbol: asNetworkSymbol('btc'), balance: '0' }),
            ),
        ).toBe(false);
    });
});

test('formatBalanceUtils', () => {
    // @ts-expect-error
    expect(formatCoinBalance(undefined)).toEqual('0');
    expect(formatCoinBalance('ssssstring')).toEqual('0');
    expect(formatCoinBalance('0')).toEqual('0');
    expect(formatCoinBalance('0.000000000000000000000000001')).toEqual('0.00');
    expect(formatCoinBalance('0.000000000000001')).toEqual('0.00');
    expect(formatCoinBalance('0.0001')).toEqual('0.0001');
    expect(formatCoinBalance('0.1')).toEqual('0.1');
    expect(formatCoinBalance('1')).toEqual('1');
    expect(formatCoinBalance('666.666')).toEqual('666.666');
    expect(formatCoinBalance('999')).toEqual('999');
    expect(formatCoinBalance('999.01')).toEqual('999.01');
    expect(formatCoinBalance('1000')).toEqual('1,000');
    expect(formatCoinBalance('1000.0001')).toEqual('1,000.0001');
    expect(formatCoinBalance('1000.000000001')).toEqual('1,000.00');
    expect(formatCoinBalance('1001.000000001')).toEqual('1,001.00');
    expect(formatCoinBalance('2600.1')).toEqual('2,600.1');
    expect(formatCoinBalance('200000')).toEqual('200,000');
    expect(formatCoinBalance('2000000')).toEqual('2,000,000');
    expect(formatCoinBalance('2900000')).toEqual('2,900,000');
    expect(formatCoinBalance('0099999999.999999999999')).toEqual('99,999,999.9…');
    expect(formatCoinBalance('0.12345678')).toEqual('0.12345678');
    expect(formatCoinBalance('10.12345678')).toEqual('10.1234567…');
    expect(formatCoinBalance('10000.123', 'cs-CZ')).toEqual('10\xa0000,123');
    expect(formatCoinBalance('10000.123', 'es-ES')).toEqual('10.000,123');
    expect(formatCoinBalance('10000.123', 'ru-RU')).toEqual('10\xa0000,123');
});
