import type { BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { AddressCorrection } from '@trezor/network-module-suite-common-types';

import { autocorrectAddress } from './bitcoinAddressValidator';

type AutocorrectAddressCase = {
    description: string;
    symbol: BitcoinNetworkSymbol;
    address: string;
    expected: AddressCorrection;
};

const autocorrectAddressCases: AutocorrectAddressCase[] = [
    {
        description: 'lowercases uppercase bech32 BTC address',
        symbol: 'btc',
        address: 'BC1QAFK4YHQVJ4WEP57M62DGRMUTLDUSQDE8ADH20D',
        expected: { address: 'bc1qafk4yhqvj4wep57m62dgrmutldusqde8adh20d', type: 'lowercase' },
    },
    {
        description: 'lowercases uppercase bech32 LTC address',
        symbol: 'ltc',
        address: 'LTC1Q0LQWSYYGG9FRQL6UJJFHEVFCULSXWLEDVV6YZC',
        expected: { address: 'ltc1q0lqwsyygg9frql6ujjfhevfculsxwledvv6yzc', type: 'lowercase' },
    },
    {
        description: 'lowercases uppercase bech32 regtest address',
        symbol: 'regtest',
        address: 'BCRT1QKVWU9G3K2PDXEWFQR7SYZ89R3GJ557L374SG5V',
        expected: { address: 'bcrt1qkvwu9g3k2pdxewfqr7syz89r3gj557l374sg5v', type: 'lowercase' },
    },
    {
        description: 'lowercases uppercase BCH CashAddr address',
        symbol: 'bch',
        address: 'BITCOINCASH:QP3WJPA3TJLJ042Z2WV7HAHSLDGWHWY0RQ9SYWJPYY',
        expected: {
            address: 'bitcoincash:qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy',
            type: 'lowercase',
        },
    },
    {
        description: 'adds bitcoincash: prefix to BCH address without it',
        symbol: 'bch',
        address: 'qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy',
        expected: {
            address: 'bitcoincash:qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy',
            type: 'bchPrefix',
        },
    },
    {
        description: 'adds bitcoincash: prefix and lowercases uppercase BCH address without prefix',
        symbol: 'bch',
        address: 'QP3WJPA3TJLJ042Z2WV7HAHSLDGWHWY0RQ9SYWJPYY',
        expected: {
            address: 'bitcoincash:qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy',
            type: 'bchPrefix',
        },
    },
    {
        description: 'returns already-correct lowercase bech32 address unchanged',
        symbol: 'btc',
        address: 'bc1qafk4yhqvj4wep57m62dgrmutldusqde8adh20d',
        expected: { address: 'bc1qafk4yhqvj4wep57m62dgrmutldusqde8adh20d', type: 'unchanged' },
    },
    {
        description: 'returns already-correct BCH address with prefix unchanged',
        symbol: 'bch',
        address: 'bitcoincash:qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy',
        expected: {
            address: 'bitcoincash:qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy',
            type: 'unchanged',
        },
    },
    {
        description: 'returns non-BCH symbol address unchanged even without prefix',
        symbol: 'btc',
        address: 'qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy',
        expected: { address: 'qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy', type: 'unchanged' },
    },
    {
        description: 'does not lowercase bech32-looking address on wrong network',
        symbol: 'ltc',
        address: 'BC1QAFK4YHQVJ4WEP57M62DGRMUTLDUSQDE8ADH20D',
        expected: { address: 'BC1QAFK4YHQVJ4WEP57M62DGRMUTLDUSQDE8ADH20D', type: 'unchanged' },
    },
];

describe('autocorrectAddress', () => {
    it.each(autocorrectAddressCases)('$description', ({ symbol, address, expected }) => {
        expect(autocorrectAddress(symbol, address)).toEqual(expected);
    });
});
