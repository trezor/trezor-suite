import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { formatCoinBalance, isAccountAwaitingActivation } from './balanceUtils';

describe('an account awaiting activation', () => {
    it.each([
        { symbol: 'xlm', balance: '0', isAwaiting: true },
        { symbol: 'xrp', balance: '0', isAwaiting: true },
        { symbol: 'xlm', balance: '10000000', isAwaiting: false },
        { symbol: 'btc', balance: '0', isAwaiting: false },
    ])('$symbol holding $balance: $isAwaiting', ({ symbol, balance, isAwaiting }) => {
        const account = mockWalletAccount({ symbol: asNetworkSymbol(symbol), balance });

        expect(isAccountAwaitingActivation(account)).toBe(isAwaiting);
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
