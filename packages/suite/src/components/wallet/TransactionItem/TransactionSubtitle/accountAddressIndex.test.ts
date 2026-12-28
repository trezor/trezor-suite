import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { findAccountsByAddress } from '@suite-common/wallet-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { findIndexedAccountsByAddress } from './accountAddressIndex';

const BTC = asNetworkSymbol('btc');
const LTC = asNetworkSymbol('ltc');
const ETH = asNetworkSymbol('eth');

const toAddress = (address: string) => ({
    address,
    path: "m/84'/0'/0'/0/0",
    transfers: 0,
    balance: '0',
    sent: '0',
    received: '0',
});

const first = mockWalletAccount({
    symbol: BTC,
    index: 0,
    descriptor: asAccountDescriptor('zpubFirst'),
    addresses: {
        used: [toAddress('bc1-first-used'), toAddress('bc1-shared')],
        unused: [toAddress('bc1-first-unused')],
        change: [toAddress('bc1-first-change')],
    },
});
const second = mockWalletAccount({
    symbol: BTC,
    index: 1,
    descriptor: asAccountDescriptor('zpubSecond'),
    addresses: { used: [toAddress('bc1-shared')], unused: [], change: [] },
});
const otherNetwork = mockWalletAccount({
    symbol: LTC,
    descriptor: asAccountDescriptor('zpubLitecoin'),
    addresses: { used: [toAddress('bc1-first-used')], unused: [], change: [] },
});
const single = mockWalletAccount({
    symbol: ETH,
    descriptor: asAccountDescriptor('0xSingle'),
});
const accounts: Account[] = [first, second, otherNetwork, single];

describe(findIndexedAccountsByAddress.name, () => {
    it.each([
        [BTC, 'bc1-first-used'],
        [BTC, 'bc1-first-unused'],
        [BTC, 'bc1-first-change'],
        // Two accounts own it: both are found, in the order of the accounts.
        [BTC, 'bc1-shared'],
        // An account is found by its descriptor too.
        [BTC, 'zpubFirst'],
        [ETH, '0xSingle'],
        // The same address on another network is another account's.
        [LTC, 'bc1-first-used'],
        [ETH, 'bc1-first-used'],
        [BTC, 'bc1-nobody'],
        // Addresses are compared as they are written.
        [ETH, '0xsingle'],
    ])('answers as findAccountsByAddress does for %s %s', (symbol, address) => {
        expect(findIndexedAccountsByAddress(accounts, symbol, address)).toEqual(
            findAccountsByAddress(symbol, address, accounts),
        );
    });

    it('names an account once when an address is listed twice', () => {
        const repeated = mockWalletAccount({
            symbol: BTC,
            descriptor: asAccountDescriptor('bc1Repeated'),
            addresses: {
                used: [toAddress('bc1Repeated')],
                unused: [],
                change: [toAddress('bc1Repeated')],
            },
        });

        expect(findIndexedAccountsByAddress([repeated], BTC, 'bc1Repeated')).toEqual([repeated]);
    });

    it('reads a new list of accounts afresh', () => {
        expect(findIndexedAccountsByAddress([first], BTC, 'bc1-shared')).toEqual([first]);
        expect(findIndexedAccountsByAddress([second], BTC, 'bc1-shared')).toEqual([second]);
    });
});
