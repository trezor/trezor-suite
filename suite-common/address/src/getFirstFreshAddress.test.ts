import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getFirstFreshAddress, getFreshAddresses } from './getFirstFreshAddress';

const testSymbol = asNetworkSymbol('test');

describe(getFirstFreshAddress.name, () => {
    it('returns all unrevealed unused addresses for utxo-based accounts in order', () => {
        const account = mockWalletAccount({
            symbol: testSymbol,
            path: "m/84'/1'/0'",
            descriptor: asAccountDescriptor('descriptorTest'),
            history: { total: 13, tokens: 0, unconfirmed: 0 },
            addresses: {
                used: [],
                unused: [
                    {
                        address: 'tb1q-first',
                        path: "m/84'/1'/0'/0/1",
                        balance: '0',
                        sent: '0',
                        received: '0',
                        transfers: 0,
                    },
                    {
                        address: 'tb1q-second',
                        path: "m/84'/1'/0'/0/2",
                        balance: '0',
                        sent: '0',
                        received: '0',
                        transfers: 0,
                    },
                    {
                        address: 'tb1q-third',
                        path: "m/84'/1'/0'/0/3",
                        balance: '0',
                        sent: '0',
                        received: '0',
                        transfers: 0,
                    },
                ],
                change: [],
            },
        });

        expect(
            getFreshAddresses(
                account,
                [
                    {
                        path: "m/84'/1'/0'/0/1",
                        address: 'tb1q-first',
                    },
                ],
                ['tb1q-third'],
                true,
            ),
        ).toEqual([
            {
                address: 'tb1q-second',
                balance: '0',
                path: "m/84'/1'/0'/0/2",
                received: '0',
                sent: '0',
                transfers: 0,
            },
        ]);
    });

    it('returns the first unrevealed unused address for utxo-based accounts', () => {
        const account = mockWalletAccount({
            symbol: testSymbol,
            path: "m/84'/1'/0'",
            descriptor: asAccountDescriptor('descriptorTest'),
            history: { total: 13, tokens: 0, unconfirmed: 0 },
            addresses: {
                used: [],
                unused: [
                    {
                        address: 'tb1q-first',
                        path: "m/84'/1'/0'/0/1",
                        balance: '0',
                        sent: '0',
                        received: '0',
                        transfers: 0,
                    },
                    {
                        address: 'tb1q-second',
                        path: "m/84'/1'/0'/0/2",
                        balance: '0',
                        sent: '0',
                        received: '0',
                        transfers: 0,
                    },
                ],
                change: [],
            },
        });

        expect(
            getFirstFreshAddress(
                account,
                [
                    {
                        path: "m/84'/1'/0'/0/1",
                        address: 'tb1q-first',
                    },
                ],
                ['tb1q-first'],
                true,
            ),
        ).toEqual({
            address: 'tb1q-second',
            balance: '0',
            path: "m/84'/1'/0'/0/2",
            received: '0',
            sent: '0',
            transfers: 0,
        });
    });

    it('returns the next address after a labeled unused address', () => {
        const account = mockWalletAccount({
            symbol: testSymbol,
            path: "m/84'/1'/0'",
            descriptor: asAccountDescriptor('descriptorTest'),
            history: { total: 13, tokens: 0, unconfirmed: 0 },
            addresses: {
                used: [],
                unused: [
                    {
                        address: 'tb1q-skipped',
                        path: "m/84'/1'/0'/0/138",
                        balance: '0',
                        sent: '0',
                        received: '0',
                        transfers: 0,
                    },
                    {
                        address: 'tb1q-labeled',
                        path: "m/84'/1'/0'/0/140",
                        balance: '0',
                        sent: '0',
                        received: '0',
                        transfers: 0,
                    },
                    {
                        address: 'tb1q-fresh',
                        path: "m/84'/1'/0'/0/141",
                        balance: '0',
                        sent: '0',
                        received: '0',
                        transfers: 0,
                    },
                ],
                change: [],
            },
        });

        expect(
            getFirstFreshAddress(
                account,
                [
                    {
                        path: "m/84'/1'/0'/0/140",
                        address: 'tb1q-labeled',
                    },
                ],
                [],
                true,
            ),
        ).toEqual({
            address: 'tb1q-fresh',
            balance: '0',
            path: "m/84'/1'/0'/0/141",
            received: '0',
            sent: '0',
            transfers: 0,
        });
    });

    it('returns the descriptor-based receive address for non-utxo accounts', () => {
        const account = mockWalletAccount({
            symbol: asNetworkSymbol('xrp'),
            path: "m/44'/144'/0'/0/0",
            descriptor: asAccountDescriptor('rXrpDescriptor'),
            history: { total: 7, tokens: 0, unconfirmed: 0 },
            addresses: undefined,
        });

        expect(getFirstFreshAddress(account, [], [], false)).toEqual({
            path: "m/44'/144'/0'/0/0",
            address: 'rXrpDescriptor',
            transfers: 7,
            balance: '0',
            sent: '0',
            received: '0',
        });
    });

    it('returns the descriptor-based receive address for non-utxo accounts with empty addresses', () => {
        const account = mockWalletAccount({
            symbol: asNetworkSymbol('trx'),
            path: "m/44'/195'/0'/0/0",
            descriptor: asAccountDescriptor('tTrxDescriptor'),
            history: { total: 3, tokens: 0, unconfirmed: 0 },
            addresses: {
                used: [],
                unused: [],
                change: [],
            },
        });

        expect(getFirstFreshAddress(account, [], [], false)).toEqual({
            path: "m/44'/195'/0'/0/0",
            address: 'tTrxDescriptor',
            transfers: 3,
            balance: '0',
            sent: '0',
            received: '0',
        });
    });

    it('returns undefined when all unused utxo addresses are already revealed or pending', () => {
        const account = mockWalletAccount({
            symbol: testSymbol,
            path: "m/84'/1'/0'",
            descriptor: asAccountDescriptor('descriptorTest'),
            history: { total: 13, tokens: 0, unconfirmed: 0 },
            addresses: {
                used: [],
                unused: [
                    {
                        address: 'tb1q-first',
                        path: "m/84'/1'/0'/0/1",
                        balance: '0',
                        sent: '0',
                        received: '0',
                        transfers: 0,
                    },
                ],
                change: [],
            },
        });

        expect(
            getFirstFreshAddress(
                account,
                [
                    {
                        path: "m/84'/1'/0'/0/1",
                        address: 'tb1q-first',
                    },
                ],
                ['tb1q-first'],
                true,
            ),
        ).toBeUndefined();
    });
});
