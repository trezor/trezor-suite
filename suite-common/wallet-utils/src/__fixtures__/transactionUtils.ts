import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type TokenTransfer, type TransferType } from '@trezor/blockchain-link-types';
import { type AccountTransaction } from '@trezor/connect';
import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { TXS } from './transactions';

export const token: TokenTransfer = {
    type: 'sent' as TransferType,
    from: 'A',
    to: 'B',
    name: 'Token name',
    symbol: 'TKNNME',
    amount: '1',
    decimals: 0,
    contract: '0x0',
};

export const analyzeTransactions = [
    {
        description: 'nothing new',
        fresh: [
            { blockHeight: 4, blockHash: '4', txid: '4' },
            { blockHeight: 3, blockHash: '3', txid: '3' },
            { blockHeight: 2, blockHash: '2', txid: '2' },
        ],
        known: [
            { blockHeight: 4, blockHash: '4', txid: '4' },
            { blockHeight: 3, blockHash: '3', txid: '3' },
            { blockHeight: 2, blockHash: '2', txid: '2' },
            { blockHeight: 1, blockHash: '1', txid: '1' },
        ],
        result: {
            newTransactions: [],
            add: [],
            remove: [],
        },
    },
    {
        description: 'one new (confirmed)',
        fresh: [
            { blockHeight: 5, blockHash: '5', txid: '5' },
            { blockHeight: 4, blockHash: '4', txid: '4' },
            { blockHeight: 3, blockHash: '3', txid: '3' },
            { blockHeight: 2, blockHash: '2', txid: '2' },
        ],
        known: [
            { blockHeight: 4, blockHash: '4', txid: '4' },
            { blockHeight: 3, blockHash: '3', txid: '3' },
            { blockHeight: 2, blockHash: '2', txid: '2' },
            { blockHeight: 1, blockHash: '1', txid: '1' },
        ],
        result: {
            newTransactions: [{ blockHeight: 5, blockHash: '5', txid: '5' }],
            add: [{ blockHeight: 5, blockHash: '5', txid: '5' }],
            remove: [],
        },
    },
    {
        description: 'one new (pending)',
        fresh: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
        known: [],
        result: {
            newTransactions: [],
            add: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
            remove: [],
        },
    },
    {
        description: 'still pending',
        fresh: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
        known: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
        result: {
            newTransactions: [],
            add: [],
            remove: [],
        },
    },
    {
        description: 'pending is gone',
        fresh: [],
        known: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
        result: {
            newTransactions: [],
            add: [],
            remove: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
        },
    },
    {
        description: 'pending txs are gone, 1 confirmed remains',
        fresh: [{ blockHeight: 1, blockHash: '1', txid: '1' }],
        known: [
            { blockHeight: undefined, blockHash: '2b', txid: '2b' },
            { blockHeight: undefined, blockHash: '2a', txid: '2a' },
            { blockHeight: 1, blockHash: '1', txid: '1' },
        ],
        result: {
            newTransactions: [],
            add: [],
            remove: [
                { blockHeight: undefined, blockHash: '2b', txid: '2b' },
                { blockHeight: undefined, blockHash: '2a', txid: '2a' },
            ],
        },
    },
    {
        description: 'pending is gone, confirmed is gone',
        fresh: [],
        known: [
            { blockHeight: undefined, blockHash: '2', txid: '2' },
            { blockHeight: 1, blockHash: '1', txid: '1' },
        ],
        result: {
            newTransactions: [],
            add: [],
            remove: [
                { blockHeight: undefined, blockHash: '2', txid: '2' },
                { blockHeight: 1, blockHash: '1', txid: '1' },
            ],
        },
    },
    {
        description: 'pending becomes confirmed',
        fresh: [{ blockHeight: 1, blockHash: '1', txid: '1' }],
        known: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
        result: {
            newTransactions: [{ blockHeight: 1, blockHash: '1', txid: '1' }],
            add: [{ blockHeight: 1, blockHash: '1', txid: '1' }],
            remove: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
        },
    },
    {
        description: 'pending missing, confirmed with different hash',
        fresh: [{ blockHeight: 1, blockHash: '1a', txid: '1a' }],
        known: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
        result: {
            newTransactions: [{ blockHeight: 1, blockHash: '1a', txid: '1a' }],
            add: [{ blockHeight: 1, blockHash: '1a', txid: '1a' }],
            remove: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
        },
    },
    {
        description: 'two new, one pending',
        fresh: [
            { blockHeight: undefined, blockHash: '4', txid: '4' },
            { blockHeight: 3, blockHash: '3', txid: '3' },
            { blockHeight: 2, blockHash: '2', txid: '2' },
            { blockHeight: 1, blockHash: '1', txid: '1' },
        ],
        known: [{ blockHeight: 1, blockHash: '1', txid: '1' }],
        result: {
            newTransactions: [
                { blockHeight: 3, blockHash: '3', txid: '3' },
                { blockHeight: 2, blockHash: '2', txid: '2' },
            ],
            add: [
                { blockHeight: undefined, blockHash: '4', txid: '4' },
                { blockHeight: 3, blockHash: '3', txid: '3' },
                { blockHeight: 2, blockHash: '2', txid: '2' },
            ],
            remove: [],
        },
    },
    {
        description: 'one new added between known',
        fresh: [
            { blockHeight: 3, blockHash: '3', txid: '3' },
            { blockHeight: 2, blockHash: '2', txid: '2' },
            { blockHeight: 1, blockHash: '1', txid: '1' },
        ],
        known: [
            { blockHeight: 3, blockHash: '3', txid: '3' },
            { blockHeight: 1, blockHash: '1', txid: '1' },
        ],
        result: {
            newTransactions: [{ blockHeight: 2, blockHash: '2', txid: '2' }],
            add: [{ blockHeight: 2, blockHash: '2', txid: '2' }],
            remove: [],
        },
    },
    {
        description: 'multiple new added between known',
        fresh: [
            { blockHeight: 4, blockHash: '4', txid: '4' },
            { blockHeight: 3, blockHash: '3b', txid: '3b' },
            { blockHeight: 3, blockHash: '3a', txid: '3a' },
            { blockHeight: 2, blockHash: '2c', txid: '2c' },
            { blockHeight: 2, blockHash: '2b', txid: '2b' },
            { blockHeight: 2, blockHash: '2a', txid: '2a' },
            { blockHeight: 1, blockHash: '1', txid: '1' },
        ],
        known: [
            { blockHeight: 3, blockHash: '3b', txid: '3b' },
            { blockHeight: 3, blockHash: '3a', txid: '3a' },
            { blockHeight: 1, blockHash: '1', txid: '1' },
        ],
        result: {
            newTransactions: [
                { blockHeight: 4, blockHash: '4', txid: '4' },
                { blockHeight: 2, blockHash: '2c', txid: '2c' },
                { blockHeight: 2, blockHash: '2b', txid: '2b' },
                { blockHeight: 2, blockHash: '2a', txid: '2a' },
            ],
            add: [
                { blockHeight: 4, blockHash: '4', txid: '4' },
                { blockHeight: 2, blockHash: '2c', txid: '2c' },
                { blockHeight: 2, blockHash: '2b', txid: '2b' },
                { blockHeight: 2, blockHash: '2a', txid: '2a' },
            ],
            remove: [],
        },
    },
    {
        description: 'no page intersection from TOP, remove known add new',
        fresh: [
            { blockHeight: undefined, blockHash: undefined, txid: '0500' },
            { blockHeight: 4, blockHash: '04', txid: '0400' },
            { blockHeight: 3, blockHash: '03', txid: '0300' },
        ],
        known: [
            { blockHeight: 2, blockHash: '02', txid: '0202' },
            { blockHeight: 2, blockHash: '02', txid: '0201' },
            { blockHeight: 1, blockHash: '01', txid: '0100' },
        ],
        result: {
            newTransactions: [
                { blockHeight: 4, blockHash: '04', txid: '0400' },
                { blockHeight: 3, blockHash: '03', txid: '0300' },
            ],
            add: [
                { blockHeight: undefined, blockHash: undefined, txid: '0500' },
                { blockHeight: 4, blockHash: '04', txid: '0400' },
                { blockHeight: 3, blockHash: '03', txid: '0300' },
            ],
            remove: [
                { blockHeight: 2, blockHash: '02', txid: '0202' },
                { blockHeight: 2, blockHash: '02', txid: '0201' },
                { blockHeight: 1, blockHash: '01', txid: '0100' },
            ],
        },
    },
    {
        description: 'rollback on second known block + 2 new txs',
        fresh: [
            { blockHeight: undefined, blockHash: '04aa', txid: '04aa01' },
            { blockHeight: 4, blockHash: '04', txid: '0400' },
            { blockHeight: 3, blockHash: '03aa', txid: '03aa00' }, // NOTE: blockHash is different than known
            { blockHeight: 2, blockHash: '02', txid: '0202' },
            { blockHeight: 2, blockHash: '02', txid: '0201' },
        ],
        known: [
            { blockHeight: 3, blockHash: '03', txid: '0300' },
            { blockHeight: 2, blockHash: '02', txid: '0202' },
            { blockHeight: 2, blockHash: '02', txid: '0201' },
            { blockHeight: 1, blockHash: '01', txid: '0100' },
        ],
        result: {
            newTransactions: [{ blockHeight: 4, blockHash: '04', txid: '0400' }],
            add: [
                { blockHeight: undefined, blockHash: '04aa', txid: '04aa01' },
                { blockHeight: 4, blockHash: '04', txid: '0400' },
                { blockHeight: 3, blockHash: '03aa', txid: '03aa00' },
            ],
            remove: [{ blockHeight: 3, blockHash: '03', txid: '0300' }],
        },
    },
    {
        description:
            'rollback, BOTTOM page intersection not satisfied, block bellow could be affected as well',
        fresh: [
            { blockHeight: 4, blockHash: '04aa', txid: '04aa00' },
            { blockHeight: 3, blockHash: '03aa', txid: '03aa01' },
            { blockHeight: 3, blockHash: '03aa', txid: '03aa00' },
        ],
        known: [
            { blockHeight: 4, blockHash: '04', txid: '0400' },
            { blockHeight: 3, blockHash: '03', txid: '0300' },
            { blockHeight: 2, blockHash: '02', txid: '0202' },
            { blockHeight: 2, blockHash: '02', txid: '0201' },
            { blockHeight: 1, blockHash: '01', txid: '0100' },
        ],
        result: {
            newTransactions: [{ blockHeight: 3, blockHash: '03aa', txid: '03aa00' }],
            add: [
                { blockHeight: 4, blockHash: '04aa', txid: '04aa00' },
                { blockHeight: 3, blockHash: '03aa', txid: '03aa01' },
                { blockHeight: 3, blockHash: '03aa', txid: '03aa00' },
            ],
            remove: [
                { blockHeight: 4, blockHash: '04', txid: '0400' },
                { blockHeight: 3, blockHash: '03', txid: '0300' },
                { blockHeight: 2, blockHash: '02', txid: '0202' },
                { blockHeight: 2, blockHash: '02', txid: '0201' },
                { blockHeight: 1, blockHash: '01', txid: '0100' },
            ],
        },
    },
];

export const analyzeTransactionsPrepending = [
    {
        description: 'pre-pending becomes confirmed, upgraded in place (no confirmed)',
        fresh: [{ blockHeight: 1, blockHash: '1', txid: '1' }],
        known: [{ blockHeight: undefined, blockHash: '1', txid: '1', deadline: 2 }],
        blockHeight: 1,
        result: {
            newTransactions: [{ blockHeight: 1, blockHash: '1', txid: '1' }],
            add: [{ blockHeight: 1, blockHash: '1', txid: '1' }],
            remove: [],
        },
    },
    {
        description: 'pre-pending stays until deadline is reached (nothing new)',
        fresh: [{ blockHeight: 1, blockHash: '2', txid: '2' }],
        known: [
            { blockHeight: undefined, blockHash: '1', txid: '1', deadline: 2 },
            { blockHeight: 1, blockHash: '2', txid: '2' },
        ],
        blockHeight: 1,
        result: {
            newTransactions: [],
            add: [],
            remove: [],
        },
    },
    {
        description: 'pre-pending stays until deadline is reached (new confirmed tx)',
        fresh: [{ blockHeight: 1, blockHash: '2', txid: '2' }],
        known: [{ blockHeight: undefined, blockHash: '1', txid: '1', deadline: 2 }],
        blockHeight: 1,
        result: {
            newTransactions: [{ blockHeight: 1, blockHash: '2', txid: '2' }],
            add: [{ blockHeight: 1, blockHash: '2', txid: '2' }],
            remove: [],
        },
    },
    {
        description: 'pre-pending stays until deadline is reached (new pending tx)',
        fresh: [{ blockHeight: undefined, blockHash: '2', txid: '2' }],
        known: [{ blockHeight: undefined, blockHash: '1', txid: '1', deadline: 2 }],
        blockHeight: 1,
        result: {
            newTransactions: [],
            add: [{ blockHeight: undefined, blockHash: '2', txid: '2' }],
            remove: [],
        },
    },
    {
        description: 'pre-pending is removed when deadline is exceeded',
        fresh: [{ blockHeight: 1, blockHash: '2', txid: '2' }],
        known: [{ blockHeight: undefined, blockHash: '1', txid: '1', deadline: 1 }],
        blockHeight: 2,
        result: {
            newTransactions: [{ blockHeight: 1, blockHash: '2', txid: '2' }],
            add: [{ blockHeight: 1, blockHash: '2', txid: '2' }],
            remove: [{ blockHeight: undefined, blockHash: '1', txid: '1', deadline: 1 }],
        },
    },
    {
        description: 'pre-pending becomes confirmed, upgraded in place (has confirmed tx)',
        fresh: [
            { blockHeight: 3, blockHash: '3', txid: '3' },
            { blockHeight: 1, blockHash: '2', txid: '2' },
        ],
        known: [
            { blockHeight: undefined, blockHash: '3', txid: '3', deadline: 3 },
            { blockHeight: 1, blockHash: '2', txid: '2' },
        ],
        blockHeight: 1,
        result: {
            newTransactions: [{ blockHeight: 3, blockHash: '3', txid: '3' }],
            add: [{ blockHeight: 3, blockHash: '3', txid: '3' }],
            remove: [],
        },
    },
    {
        description: 'pre-pending confirms past its deadline, upgraded in place (no confirmed)',
        fresh: [{ blockHeight: 1, blockHash: '1', txid: '1' }],
        known: [{ blockHeight: undefined, blockHash: '1', txid: '1', deadline: 2 }],
        blockHeight: 3,
        result: {
            newTransactions: [{ blockHeight: 1, blockHash: '1', txid: '1' }],
            add: [{ blockHeight: 1, blockHash: '1', txid: '1' }],
            remove: [],
        },
    },
    {
        description: 'pre-pending confirms past its deadline, upgraded in place (has confirmed tx)',
        fresh: [
            { blockHeight: 3, blockHash: '3', txid: '3' },
            { blockHeight: 1, blockHash: '2', txid: '2' },
        ],
        known: [
            { blockHeight: undefined, blockHash: '3', txid: '3', deadline: 3 },
            { blockHeight: undefined, blockHash: '4', txid: '4', deadline: 3 },
            { blockHeight: 1, blockHash: '2', txid: '2' },
        ],
        blockHeight: 4,
        result: {
            newTransactions: [{ blockHeight: 3, blockHash: '3', txid: '3' }],
            add: [{ blockHeight: 3, blockHash: '3', txid: '3' }],
            remove: [{ blockHeight: undefined, blockHash: '4', txid: '4', deadline: 3 }],
        },
    },
    {
        description: 'pre-pending reaches mempool, upgraded in place without eviction',
        fresh: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
        known: [
            { blockHeight: undefined, blockHash: '1', txid: '1', deadline: 2 },
            { blockHeight: 1, blockHash: '2', txid: '2' },
        ],
        blockHeight: 1,
        result: {
            newTransactions: [],
            add: [{ blockHeight: undefined, blockHash: '1', txid: '1' }],
            remove: [],
        },
    },
    {
        description:
            'pre-pending stays until deadline is reached (new pending tx, known confirmed tx)',
        fresh: [{ blockHeight: undefined, blockHash: '3', txid: '3' }],
        known: [
            { blockHeight: undefined, blockHash: '1', txid: '1', deadline: 2 },
            { blockHeight: 1, blockHash: '2', txid: '2' },
        ],
        blockHeight: 1,
        result: {
            newTransactions: [],
            add: [{ blockHeight: undefined, blockHash: '3', txid: '3' }],
            remove: [],
        },
    },
    {
        description: 'pre-pending is removed when deadline is exceeded (known confirmed tx)',
        fresh: [
            { blockHeight: 5, blockHash: '5', txid: '5' },
            { blockHeight: 1, blockHash: '3', txid: '3' },
        ],
        known: [
            { blockHeight: undefined, blockHash: '1', txid: '1', deadline: 1 },
            { blockHeight: 1, blockHash: '3', txid: '3' },
        ],
        blockHeight: 2,
        result: {
            newTransactions: [{ blockHeight: 5, blockHash: '5', txid: '5' }],
            add: [{ blockHeight: 5, blockHash: '5', txid: '5' }],
            remove: [{ blockHeight: undefined, blockHash: '1', txid: '1', deadline: 1 }],
        },
    },
    {
        description: 'pre-pending stays until its deadline when there is no history, which goes',
        fresh: [],
        known: [
            { blockHeight: undefined, blockHash: '1', txid: '1', deadline: 2 },
            { blockHeight: 1, blockHash: '2', txid: '2' },
        ],
        blockHeight: 1,
        result: {
            newTransactions: [],
            add: [],
            remove: [{ blockHeight: 1, blockHash: '2', txid: '2' }],
        },
    },
    {
        description: 'pre-pending is removed with the known history once its deadline passed',
        fresh: [],
        known: [
            { blockHeight: undefined, blockHash: '1', txid: '1', deadline: 2 },
            { blockHeight: 1, blockHash: '2', txid: '2' },
        ],
        blockHeight: 3,
        result: {
            newTransactions: [],
            add: [],
            remove: [
                { blockHeight: 1, blockHash: '2', txid: '2' },
                { blockHeight: undefined, blockHash: '1', txid: '1', deadline: 2 },
            ],
        },
    },
];

export const enhanceTransaction = [
    {
        tx: {
            amount: '123',
            blockHash: '00000000000000000017277948d61a631dae6cce1d7fb501301b825599189f51',
            blockHeight: 590093,
            blockTime: 1565797979,
            fee: '0.00002929',
            totalSpent: '123.00002929',
            targets: [],
            tokens: [
                {
                    contract: '0x0f5d2fb29fb7d3cfee444a200298f468908cc942',
                    amount: '10',
                    decimals: 18,
                    from: '0x75e68d3b6acd23e79e395fa627ae5cae605c03d3',
                    name: 'Decentraland MANA',
                    symbol: 'MANA',
                    to: '0x73d0385f4d8e00c5e6504c6030f47bf6212736a8',
                    type: 'recv',
                },
            ],
            txid: '7e58757f43015242c0efa29447bea4583336f2358fdff587b52bbe040ad8982a',
            type: 'sent',
            details: {
                vin: [
                    {
                        addresses: ['tb1q4nytpy37cuz8yndtfqpau4nzsva0jh787ny3yg'],
                        isAddress: true,
                        n: 0,
                        sequence: 4294967294,
                        txid: 'c894b064beb2f9be4b0d64cffcd89da2e8dc6decac399f5617323a303e07e4e1',
                        value: '80720012',
                    },
                ],
                vout: [
                    {
                        addresses: ['tb1q4s560ew83wcd6lcjg7uku9qlx4p6gwh74q4jap'],
                        hex: '0014ac29a7e5c78bb0dd7f1247b96e141f3543a43afe',
                        isAddress: true,
                        n: 0,
                        value: '80718868',
                    },
                    {
                        addresses: ['mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q'],
                        hex: '76a914a579388225827d9f2fe9014add644487808c695d88ac',
                        isAddress: true,
                        n: 1,
                        value: '1000',
                    },
                ],
                size: 225,
                totalInput: '80720012',
                totalOutput: '80719868',
            },
        },
        account: mockWalletAccount({
            deviceState: '1stTestnetAddress@device_id:0',
            descriptor: asAccountDescriptor(
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
            ),
            symbol: asNetworkSymbol('btc'),
        }),
        result: {
            amount: '123',
            blockHash: '00000000000000000017277948d61a631dae6cce1d7fb501301b825599189f51',
            blockHeight: 590093,
            blockTime: 1565797979,
            descriptor:
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
            deviceState: '1stTestnetAddress@device_id:0',
            fee: '0.00002929',
            totalSpent: '123.00002929',
            symbol: asNetworkSymbol('btc'),
            targets: [],
            tokens: [
                {
                    contract: '0x0f5d2fb29fb7d3cfee444a200298f468908cc942',
                    amount: '10',
                    decimals: 18,
                    from: '0x75e68d3b6acd23e79e395fa627ae5cae605c03d3',
                    name: 'Decentraland MANA',
                    symbol: 'MANA',
                    to: '0x73d0385f4d8e00c5e6504c6030f47bf6212736a8',
                    type: 'recv',
                },
            ],
            txid: '7e58757f43015242c0efa29447bea4583336f2358fdff587b52bbe040ad8982a',
            type: 'sent',
            details: {
                vin: [
                    {
                        addresses: ['tb1q4nytpy37cuz8yndtfqpau4nzsva0jh787ny3yg'],
                        isAddress: true,
                        n: 0,
                        sequence: 4294967294,
                        txid: 'c894b064beb2f9be4b0d64cffcd89da2e8dc6decac399f5617323a303e07e4e1',
                        value: '80720012',
                    },
                ],
                vout: [
                    {
                        addresses: ['tb1q4s560ew83wcd6lcjg7uku9qlx4p6gwh74q4jap'],
                        hex: '0014ac29a7e5c78bb0dd7f1247b96e141f3543a43afe',
                        isAddress: true,
                        n: 0,
                        value: '80718868',
                    },
                    {
                        addresses: ['mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q'],
                        hex: '76a914a579388225827d9f2fe9014add644487808c695d88ac',
                        isAddress: true,
                        n: 1,
                        value: '1000',
                    },
                ],
                size: 225,
                totalInput: '80720012',
                totalOutput: '80719868',
            },
        },
    },
    {
        tx: {
            amount: '0.00006497',
            blockHash: '00000000000000000017277948d61a631dae6cce1d7fb501301b825599189f51',
            blockHeight: 590093,
            blockTime: 1565797979,
            fee: '0.00002929',
            totalSpent: '0.00009426',
            targets: [
                {
                    addresses: ['0x4f4f1488acb1ae1b46146ceff804f591dfe660ac'],
                    isAddress: true,
                    amount: '1234',
                },
            ],
            tokens: [],
            txid: '7e58757f43015242c0efa29447bea4583336f2358fdff587b52bbe040ad8982a',
            type: 'sent',
            details: {
                vin: [],
                vout: [],
                totalInput: '10000000',
                totalOutput: '10000000',
                size: 255,
            },
        },
        account: mockWalletAccount({
            deviceState: '1stTestnetAddress@device_id:0',
            descriptor: asAccountDescriptor(
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
            ),
            symbol: asNetworkSymbol('btc'),
        }),
        result: {
            amount: '0.00006497',
            blockHash: '00000000000000000017277948d61a631dae6cce1d7fb501301b825599189f51',
            blockHeight: 590093,
            blockTime: 1565797979,
            descriptor:
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
            deviceState: '1stTestnetAddress@device_id:0',
            fee: '0.00002929',
            totalSpent: '0.00009426',
            symbol: asNetworkSymbol('btc'),
            targets: [
                {
                    addresses: ['0x4f4f1488acb1ae1b46146ceff804f591dfe660ac'],
                    isAddress: true,
                    amount: '1234',
                },
            ],
            tokens: [],
            txid: '7e58757f43015242c0efa29447bea4583336f2358fdff587b52bbe040ad8982a',
            type: 'sent',
            details: {
                vin: [],
                vout: [],
                totalInput: '10000000',
                totalOutput: '10000000',
                size: 255,
            },
        },
    },
    {
        tx: {
            amount: '0.00006497',
            blockHash: '00000000000000000017277948d61a631dae6cce1d7fb501301b825599189f51',
            blockHeight: 590093,
            blockTime: 1565797979,
            fee: '0.00002929',
            totalSpent: '0.00009426',
            targets: [
                {
                    addresses: ['0x4f4f1488acb1ae1b46146ceff804f591dfe660ac'],
                    isAddress: true,
                    amount: 1234,
                },
            ],
            tokens: [],
            txid: '7e58757f43015242c0efa29447bea4583336f2358fdff587b52bbe040ad8982a',
            type: 'sent',
            details: {
                vin: [],
                vout: [],
                totalInput: '10000000',
                totalOutput: '10000000',
                size: 255,
            },
        },
        account: mockWalletAccount({
            deviceState: '1stTestnetAddress@device_id:0',
            descriptor: asAccountDescriptor(
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
            ),
            symbol: asNetworkSymbol('btc'),
        }),
        result: {
            amount: '0.00006497',
            blockHash: '00000000000000000017277948d61a631dae6cce1d7fb501301b825599189f51',
            blockHeight: 590093,
            blockTime: 1565797979,
            descriptor:
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
            deviceState: '1stTestnetAddress@device_id:0',
            fee: '0.00002929',
            totalSpent: '0.00009426',
            symbol: asNetworkSymbol('btc'),
            targets: [
                {
                    addresses: ['0x4f4f1488acb1ae1b46146ceff804f591dfe660ac'],
                    isAddress: true,
                    amount: 1234,
                },
            ],
            tokens: [],
            txid: '7e58757f43015242c0efa29447bea4583336f2358fdff587b52bbe040ad8982a',
            type: 'sent',
            details: {
                vin: [],
                vout: [],
                totalInput: '10000000',
                totalOutput: '10000000',
                size: 255,
            },
        },
    },
];

const CHAINED_TXS = {
    'account1-key': [
        {
            descriptor: 'account1',
            txid: 'ABCD-child-child-child',
            type: 'received', // 3rd
            details: {
                vin: [{ txid: 'ABCD-child-child' }],
            },
        },
        {
            descriptor: 'account1',
            txid: 'ABCD-child-child',
            type: 'sent', // 2nd tx in chain to account 3
            details: {
                vin: [{ txid: 'ABCD-child' }],
            },
        },
        {
            descriptor: 'account1',
            txid: 'ABCD-child',
            type: 'received', // 1st
            details: {
                vin: [{ txid: 'ABCD' }],
            },
        },
    ],
    'account2-key': [
        {
            descriptor: 'account2',
            txid: '4567',
            details: {
                vin: [{ txid: '8910' }],
            },
        },
        {
            descriptor: 'account2',
            txid: 'ABCD-child', // 1st tx in chain to account 1
            type: 'sent',
            details: {
                vin: [{ txid: 'ABCD' }],
            },
        },
    ],
    'account3-key': [
        {
            descriptor: 'account3',
            txid: 'external_txid',
            type: 'sent', // 4th tx in chain spend to somewhere else
            details: {
                vin: [{ txid: 'ABCD-child-child-child' }],
            },
        },
        {
            descriptor: 'account3',
            txid: 'ABCD-child-child-child',
            type: 'sent', // 3rd tx in chain back to account 1
            details: {
                vin: [{ txid: 'ABCD-child-child' }],
            },
        },
        {
            descriptor: 'account3',
            txid: 'ABCD-child-child',
            type: 'received', // 2nd
            details: {
                vin: [{ txid: 'ABCD-child' }],
            },
        },
    ],
};

export const findChainedTransactions = [
    {
        description: 'deeply chained transactions by account 1',
        descriptor: 'account1',
        txid: 'ABCD',
        transactions: CHAINED_TXS,
        result: {
            own: [
                { txid: 'ABCD-child' },
                { txid: 'ABCD-child-child' },
                { txid: 'ABCD-child-child-child' },
            ],
            others: [{ txid: 'external_txid' }],
        },
    },
    {
        description: 'deeply chained transactions by account 2',
        descriptor: 'account2',
        txid: 'ABCD',
        transactions: CHAINED_TXS,
        result: {
            own: [{ txid: 'ABCD-child' }],
            others: [
                { txid: 'ABCD-child-child' },
                { txid: 'ABCD-child-child-child' },
                { txid: 'external_txid' },
            ],
        },
    },
    {
        description: 'last from chained transactions by account 1',
        descriptor: 'account2',
        txid: 'ABCD-child-child-child',
        transactions: CHAINED_TXS,
        result: {
            own: [],
            others: [{ txid: 'external_txid' }],
        },
    },
    {
        description: 'last from chained transactions by account 3',
        descriptor: 'account3',
        txid: 'ABCD-child-child-child',
        transactions: CHAINED_TXS,
        result: {
            own: [{ txid: 'external_txid' }],
            others: [],
        },
    },
    {
        description: 'no results',
        descriptor: 'account3',
        txid: 'external_txid',
        transactions: CHAINED_TXS,
        result: undefined,
    },
];

type OpReturnRbfParamsFixture = {
    description: string;
    opReturn: { addresses?: string[]; hex?: string };
    data?: { dataHex: string; dataAscii: string };
};

const getOpReturnRbfParams = ({ description, opReturn, data }: OpReturnRbfParamsFixture) => ({
    description,
    account: {
        networkType: 'bitcoin',
        addresses: {
            change: [{ address: '1234', path: 'm/44/1' }],
            used: [{ address: 'abcd', path: 'm/44/0' }],
            unused: [],
        },
    },
    tx: {
        type: 'sent',
        txid: '1A2b',
        rbf: true,
        fee: '366',
        details: {
            size: 100,
            vin: [{ txid: 'prevTxid', value: '1', addresses: ['abcd'] }],
            vout: [
                { isAddress: true, addresses: ['xyz0'] },
                { isAddress: false, ...opReturn },
            ],
        },
    },
    result: data && {
        type: 'bitcoin',
        txid: '1A2b',
        baseFee: 366,
        feeRate: '4',
        utxo: [
            {
                address: 'abcd',
                path: 'm/44/0',
                blockHeight: 0,
                confirmations: 0,
                txid: 'prevTxid',
                amount: '1',
                vout: 0,
                required: true,
            },
        ],
        outputs: [
            { type: 'payment', address: 'xyz0' },
            { type: 'opreturn', ...data },
        ],
    },
});

// Explicitly typed so the generated declaration does not inline every literal and exceed the size limit.
export const getRbfParams: {
    description: string;
    account: unknown;
    tx: unknown;
    result: unknown;
}[] = [
    {
        description: 'invalid account',
        account: { networkType: 'ethereum' },
        tx: {},
        result: undefined,
    },
    {
        description: 'invalid tx (type recv)',
        account: { networkType: 'bitcoin' },
        tx: { type: 'recv' },
        result: undefined,
    },
    {
        // A stranger's transfer out of the account is labelled 'sent' as well, but replacing it
        // would re-sign at the stranger's nonce, so it must not be offered as replaceable.
        description: 'ethereum tx signed by somebody else',
        account: {
            networkType: 'ethereum',
            descriptor: '0x37567E60ab231b7D7f26B5b34FDD719098E4Ee1b',
        },
        tx: {
            type: 'sent',
            txid: '0xabcd',
            rbf: true,
            blockHeight: -1,
            ethereumSpecific: { nonce: 45, gasLimit: 21000, gasPrice: '1000000000' },
            details: {
                vin: [{ addresses: ['0x0F6666bC699aec39b846E898473e9CAec5a6b821'] }],
                vout: [{ isAddress: true, addresses: ['0xdead'] }],
            },
        },
        result: undefined,
    },
    {
        description: 'ethereum tx signed by the account itself',
        account: {
            networkType: 'ethereum',
            symbol: asNetworkSymbol('eth'),
            descriptor: '0x37567E60ab231b7D7f26B5b34FDD719098E4Ee1b',
        },
        tx: {
            type: 'sent',
            txid: '0xbeef',
            rbf: true,
            blockHeight: -1,
            ethereumSpecific: { nonce: 45, gasLimit: 21000, gasPrice: '1000000000' },
            details: {
                // Lower-cased, as blockbook may report it — authorship must still match.
                vin: [{ addresses: ['0x37567e60ab231b7d7f26b5b34fdd719098e4ee1b'] }],
                vout: [
                    {
                        isAddress: true,
                        addresses: ['0xfAEEEB8Fd7D41a6a8223DD36D347DBe56c13fe61'],
                        value: '1000000000000000000',
                    },
                ],
            },
        },
        result: {
            type: 'ethereum',
            txid: '0xbeef',
            outputs: [
                {
                    type: 'payment',
                    address: '0xfAEEEB8Fd7D41a6a8223DD36D347DBe56c13fe61',
                    amount: '1000000000000000000',
                    formattedAmount: '1',
                },
            ],
            ethereumNonce: 45,
            transactionData: '',
            gasPrice: '1',
            maxFeePerGas: '',
            maxPriorityFeePerGas: '',
        },
    },
    {
        description: 'invalid tx (rbf false)',
        account: { networkType: 'bitcoin' },
        tx: { type: 'sent', rbf: false },
        result: undefined,
    },
    {
        description: 'invalid tx (no details)',
        account: { networkType: 'bitcoin' },
        tx: { type: 'sent', rbf: true, details: undefined },
        result: undefined,
    },
    {
        description: 'invalid tx (confirmed)',
        account: { networkType: 'bitcoin' },
        tx: { type: 'sent', rbf: true, details: {}, blockHeight: 1 },
        result: undefined,
    },
    {
        description: 'addresses not found',
        account: { networkType: 'bitcoin' },
        tx: {
            type: 'sent',
            rbf: true,
            details: {
                vin: [
                    {
                        addresses: ['abcd'],
                    },
                ],
                vout: [
                    {
                        isAddress: true,
                        addresses: ['abcd'],
                    },
                ],
            },
        },
        result: undefined,
    },
    {
        description: 'outputs not found',
        account: {
            networkType: 'bitcoin',
            addresses: {
                change: [],
                used: [{ address: 'abcd' }],
                unused: [],
            },
        },
        tx: {
            type: 'sent',
            rbf: true,
            details: {
                vin: [
                    {
                        addresses: ['abcd'],
                    },
                ],
                vout: [],
            },
        },
        result: undefined,
    },
    {
        description: 'without change address',
        account: {
            networkType: 'bitcoin',
            addresses: {
                change: [{ address: '1234', path: 'm/44/1' }],
                used: [{ address: 'abcd', path: 'm/44/0' }],
                unused: [],
            },
        },
        tx: {
            type: 'self',
            txid: '1A2b',
            rbf: true,
            fee: '166',
            details: {
                size: 100,
                vin: [
                    {
                        txid: 'prevTxid',
                        value: '1',
                        addresses: ['abcd'],
                    },
                ],
                vout: [
                    {
                        isAddress: true,
                        addresses: ['xyz0'],
                    },
                ],
            },
        },
        result: {
            type: 'bitcoin',
            txid: '1A2b',
            baseFee: 166,
            feeRate: '2',
            utxo: [
                {
                    address: 'abcd',
                    path: 'm/44/0',
                    blockHeight: 0,
                    confirmations: 0,
                    txid: 'prevTxid',
                    amount: '1',
                    vout: 0,
                    required: true,
                },
            ],
            changeAddress: undefined,
            outputs: [
                {
                    type: 'payment',
                    address: 'xyz0',
                },
            ],
        },
    },
    {
        description: 'success',
        account: {
            networkType: 'bitcoin',
            addresses: {
                change: [{ address: '1234', path: 'm/44/1' }],
                used: [{ address: 'abcd', path: 'm/44/0' }],
                unused: [],
            },
        },
        tx: {
            type: 'sent',
            txid: '1A2b',
            rbf: true,
            fee: '366',
            details: {
                size: 100,
                vin: [
                    {
                        txid: 'prevTxid',
                        value: '1',
                        addresses: ['abcd'],
                    },
                ],
                vout: [
                    {
                        isAddress: true,
                        addresses: ['xyz0'],
                    },
                    {
                        isAddress: true,
                        addresses: ['1234'],
                    },
                ],
            },
        },
        result: {
            type: 'bitcoin',
            txid: '1A2b',
            baseFee: 366,
            feeRate: '4',
            utxo: [
                {
                    address: 'abcd',
                    path: 'm/44/0',
                    blockHeight: 0,
                    confirmations: 0,
                    txid: 'prevTxid',
                    amount: '1',
                    vout: 0,
                    required: true,
                },
            ],
            changeAddress: {
                address: '1234',
                path: 'm/44/1',
            },
            outputs: [
                {
                    type: 'payment',
                    address: 'xyz0',
                },
                {
                    type: 'change',
                    address: '1234',
                },
            ],
        },
    },
    {
        description: 'with OP_RETURN output',
        account: {
            networkType: 'bitcoin',
            addresses: {
                change: [{ address: '1234', path: 'm/44/1' }],
                used: [{ address: 'abcd', path: 'm/44/0' }],
                unused: [],
            },
        },
        tx: {
            type: 'sent',
            txid: '1A2b',
            rbf: true,
            fee: '366',
            details: {
                size: 100,
                vin: [
                    {
                        txid: 'prevTxid',
                        value: '1',
                        addresses: ['abcd'],
                    },
                ],
                vout: [
                    {
                        isAddress: true,
                        addresses: ['xyz0'],
                    },
                    {
                        isAddress: false,
                        addresses: ['OP_RETURN (foobar)'],
                        hex: '6a06666f6f626172',
                    },
                    {
                        isAddress: true,
                        addresses: ['1234'],
                    },
                ],
            },
        },
        result: {
            type: 'bitcoin',
            txid: '1A2b',
            baseFee: 366,
            feeRate: '4',
            utxo: [
                {
                    address: 'abcd',
                    path: 'm/44/0',
                    blockHeight: 0,
                    confirmations: 0,
                    txid: 'prevTxid',
                    amount: '1',
                    vout: 0,
                    required: true,
                },
            ],
            changeAddress: {
                address: '1234',
                path: 'm/44/1',
            },
            outputs: [
                {
                    type: 'payment',
                    address: 'xyz0',
                },
                {
                    type: 'opreturn',
                    dataAscii: 'foobar',
                    dataHex: '666f6f626172',
                },
                {
                    type: 'change',
                    address: '1234',
                },
            ],
        },
    },
    getOpReturnRbfParams({
        description: 'with non-ASCII OP_RETURN output',
        opReturn: { addresses: ['OP_RETURN 000102ff8089abcd'], hex: '6a08000102ff8089abcd' },
        data: {
            dataHex: '000102ff8089abcd',
            dataAscii: '\u0000\u0001\u0002\ufffd\ufffd\ufffd\ufffd\ufffd',
        },
    }),
    getOpReturnRbfParams({
        description: 'with OP_PUSHDATA1 (80 byte) OP_RETURN output',
        opReturn: {
            addresses: [`OP_RETURN (${'a'.repeat(80)})`],
            hex: `6a4c50${'61'.repeat(80)}`,
        },
        data: { dataHex: '61'.repeat(80), dataAscii: 'a'.repeat(80) },
    }),
    getOpReturnRbfParams({
        description: 'with one-byte OP_RETURN output 0x01',
        opReturn: { addresses: ['OP_RETURN 01'], hex: '6a0101' },
        data: { dataHex: '01', dataAscii: '\u0001' },
    }),
    getOpReturnRbfParams({
        description: 'with one-byte OP_RETURN output 0x81',
        opReturn: { addresses: ['OP_RETURN 81'], hex: '6a0181' },
        data: { dataHex: '81', dataAscii: '\ufffd' },
    }),
    getOpReturnRbfParams({
        description: 'with OP_RETURN output without addresses array',
        opReturn: { hex: '6a06666f6f626172' },
        data: { dataHex: '666f6f626172', dataAscii: 'foobar' },
    }),
    getOpReturnRbfParams({
        description: 'with OP_RETURN output without script (not replaceable)',
        opReturn: { addresses: ['OP_RETURN (foobar)'] },
    }),
    getOpReturnRbfParams({
        description: 'with opcode-encoded OP_RETURN OP_1 (not replaceable)',
        opReturn: { addresses: ['OP_RETURN 01'], hex: '6a51' },
    }),
    getOpReturnRbfParams({
        description: 'with non-minimal OP_PUSHDATA1 OP_RETURN (not replaceable)',
        opReturn: { addresses: ['OP_RETURN 01'], hex: '6a4c0101' },
    }),
    getOpReturnRbfParams({
        description: 'with multi-push OP_RETURN output (not replaceable)',
        opReturn: { addresses: ['OP_RETURN 0102 03'], hex: '6a02010201ff' },
    }),
];

export const getAccountTransactions = [
    {
        testName: 'BTC account, 2txs',
        transactions: TXS,
        account: mockWalletAccount({
            deviceState: '1stTestnetAddress@device_id:0',
            descriptor: asAccountDescriptor(
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
            ),
            symbol: asNetworkSymbol('btc'),
        }),
        result: [
            {
                amount: '0.00006497',
                blockHash: '00000000000000000017277948d61a631dae6cce1d7fb501301b825599189f51',
                blockHeight: 590093,
                blockTime: 1565797979,
                descriptor:
                    'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
                deviceState: '1stTestnetAddress@device_id:0',
                fee: '0.00002929',

                symbol: asNetworkSymbol('btc'),
                targets: [
                    { addresses: ['36JkLACrdxARqXXffZk91V9W6SJvghKaVK'], amount: '0.00006497' },
                ],
                tokens: [],
                txid: '7e58757f43015242c0efa29447bea4583336f2358fdff587b52bbe040ad8982a',
                type: 'sent',
            },
            {
                amount: '0.00319322',
                blockHash: '00000000000000000017277948d61a631dae6cce1d7fb501301b825599189f51',
                blockHeight: 590093,
                blockTime: 1565797979,
                descriptor:
                    'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
                deviceState: '1stTestnetAddress@device_id:0',
                fee: '0.00000166',

                symbol: asNetworkSymbol('btc'),
                targets: [
                    { addresses: ['3Bvy87TmQhhSBqfiCBh8w5yPx6usiDM8SY'], amount: '0.00319488' },
                ],
                tokens: [],
                txid: 'fa80a9949f1094119195064462f54d0e0eabd3139becd4514ae635b8c7fe3a46',
                type: 'recv',
            },
        ],
    },
    {
        testName: 'XRP testnet account, 2',
        transactions: TXS,
        account: mockWalletAccount({
            deviceState: '1stTestnetAddress@device_id:0',
            descriptor: asAccountDescriptor('rNaqKtKrMSwpwZSzRckPf7S96DkimjkF4H'),
            symbol: asNetworkSymbol('txrp'),
        }),
        result: [
            {
                descriptor: 'rNaqKtKrMSwpwZSzRckPf7S96DkimjkF4H',
                deviceState: '1stTestnetAddress@device_id:0',
                symbol: asNetworkSymbol('txrp'),
                type: 'recv',
                txid: 'A62FDA65E3B84FA2BED47086DB9458CFF8AF475196E327FC51DA0143BD998A9B',
                blockTime: 621951942,
                blockHeight: 454901,
                blockHash: 'A62FDA65E3B84FA2BED47086DB9458CFF8AF475196E327FC51DA0143BD998A9B',
                amount: '0.1',
                fee: '0.000012',
                targets: [
                    {
                        addresses: ['rMGDshGtHriKoC4pGGzWxyQfof1Gk9zV5k'],
                        isAddress: true,
                        amount: '0.1',
                    },
                ],
                tokens: [],
            },
            {
                descriptor: 'rNaqKtKrMSwpwZSzRckPf7S96DkimjkF4H',
                deviceState: '1stTestnetAddress@device_id:0',
                symbol: asNetworkSymbol('txrp'),
                type: 'recv',
                txid: 'DFA960521E384047E56946F9A441FB717475D132E49737A347CA8B6C80AFC84B',
                blockTime: 621951942,
                blockHeight: 454901,
                blockHash: 'DFA960521E384047E56946F9A441FB717475D132E49737A347CA8B6C80AFC84B',
                amount: '0.1',
                fee: '0.000012',
                targets: [
                    {
                        addresses: ['rMGDshGtHriKoC4pGGzWxyQfof1Gk9zV5k'],
                        isAddress: true,
                        amount: '0.1',
                    },
                ],
                tokens: [],
            },
        ],
    },
    {
        testName: 'eth account, 5 txs',
        transactions: TXS,
        account: mockWalletAccount({
            deviceState: '1stTestnetAddress@device_id:0',
            descriptor: asAccountDescriptor('0xFA01a39f8Abaeb660c3137f14A310d0b414b2A15'),
            symbol: asNetworkSymbol('eth'),
        }),
        result: [
            {
                descriptor: '0xFA01a39f8Abaeb660c3137f14A310d0b414b2A15',
                deviceState: '1stTestnetAddress@device_id:0',
                symbol: asNetworkSymbol('eth'),
                type: 'recv',
                txid: '0x63635c5ca1e21d13780d5a0a66cc16dfe0b49ffb9eff191f15b3da271b1ad1d3',
                blockTime: 1495456394,
                blockHeight: 3748932,
                blockHash: '0x4e20bad727d86fb138c2ce1f52141648378c83acc2cd8d5e220f2fd90b581e59',
                amount: '0.000316822',
                fee: '0.000441',
                targets: [
                    { addresses: ['0x73d0385f4d8e00c5e6504c6030f47bf6212736a8'], isAddress: true },
                ],
                tokens: [],
                ethereumSpecific: {
                    status: -2,
                    nonce: 4,
                    gasLimit: 21000,
                    gasUsed: 21000,
                    gasPrice: '21000000000',
                },
            },
            {
                descriptor: '0xFA01a39f8Abaeb660c3137f14A310d0b414b2A15',
                deviceState: '1stTestnetAddress@device_id:0',
                symbol: asNetworkSymbol('eth'),
                type: 'sent',
                txid: '0x5f3cba8a6dee792594dcce71c5aa39a872bce57cb33e0da8db02d9f2f865806c',
                blockTime: 1494938897,
                blockHeight: 3716306,
                blockHash: '0x7ccd4d3e0758caa38217ba53aeffce99f04fd3baef9ee1a4b77836742decfd22',
                amount: '0.00124351',
                fee: '0.00042',
                targets: [
                    {
                        addresses: ['0x73d0385f4d8e00c5e6504c6030f47bf6212736a8'],
                        isAddress: true,
                        amount: '0.00124351',
                    },
                ],
                tokens: [],
                ethereumSpecific: {
                    status: -2,
                    nonce: 1,
                    gasLimit: 21000,
                    gasUsed: 21000,
                    gasPrice: '20000000000',
                },
            },
            {
                descriptor: '0xFA01a39f8Abaeb660c3137f14A310d0b414b2A15',
                deviceState: '1stTestnetAddress@device_id:0',
                symbol: asNetworkSymbol('eth'),
                type: 'sent',
                txid: '0xfaae2e7927e97002f15300c6011ca792243cbd57d574db34ccb2a9c18c272b3e',
                blockTime: 1493811343,
                blockHeight: 3643068,
                blockHash: '0x48a016dd2bde9ee285a9bd251de2a848585cac4f4fa31ad699e72df72988b15f',
                amount: '0',
                fee: '0.00073568',
                targets: [],
                tokens: [
                    {
                        type: 'sent',
                        name: 'Golem Network Token',
                        symbol: 'GNT',
                        contract: '0xa74476443119a942de498590fe1f2454d7d4ac0d',
                        decimals: 18,
                        amount: '23000000000000000000',
                        from: '0xfa01a39f8abaeb660c3137f14a310d0b414b2a15',
                        to: '0xbc8580e0135a8e82722657f3e024c833d57df912',
                    },
                ],
                ethereumSpecific: {
                    status: -2,
                    nonce: 0,
                    gasLimit: 56784,
                    gasUsed: 36784,
                    gasPrice: '20000000000',
                },
            },
            {
                descriptor: '0xFA01a39f8Abaeb660c3137f14A310d0b414b2A15',
                deviceState: '1stTestnetAddress@device_id:0',
                symbol: asNetworkSymbol('eth'),
                type: 'recv',
                txid: '0x0833ce97c3f4ce6c170c94aff0acfa1cbfd528bf0d3faa06676cad7daddd2e5c',
                blockTime: 1493811263,
                blockHeight: 3643065,
                blockHash: '0x0a7a90d34157253a6363d33f7aaa301cb171b4917908d4e896a4a7e5bf5e9c0a',
                amount: '0.00239919',
                fee: '0.00042',
                targets: [
                    { addresses: ['0x73d0385f4d8e00c5e6504c6030f47bf6212736a8'], isAddress: true },
                ],
                tokens: [],
                ethereumSpecific: {
                    status: -2,
                    nonce: 2,
                    gasLimit: 21000,
                    gasUsed: 21000,
                    gasPrice: '20000000000',
                },
            },
            {
                descriptor: '0xFA01a39f8Abaeb660c3137f14A310d0b414b2A15',
                deviceState: '1stTestnetAddress@device_id:0',
                symbol: asNetworkSymbol('eth'),
                type: 'recv',
                txid: '0xcef7e6fbb7f61df35eb6dd5c26f75c15152f83298d060e4c6b6850a835e2d9cd',
                blockTime: 1493721184,
                blockHeight: 3637164,
                blockHash: '0x3df882d951deeacb1cbbcc9f97bf1c7a8448d2669047a96a8cb2ad1051a5183a',
                amount: '0',
                fee: '0.00103568',
                targets: [],
                tokens: [
                    {
                        type: 'recv',
                        name: 'Golem Network Token',
                        symbol: 'GNT',
                        contract: '0xa74476443119a942de498590fe1f2454d7d4ac0d',
                        decimals: 18,
                        amount: '23000000000000000000',
                        from: '0x73d0385f4d8e00c5e6504c6030f47bf6212736a8',
                        to: '0xfa01a39f8abaeb660c3137f14a310d0b414b2a15',
                    },
                ],
                ethereumSpecific: {
                    status: -2,
                    nonce: 1,
                    gasLimit: 56784,
                    gasUsed: 51784,
                    gasPrice: '20000000000',
                },
            },
        ],
    },
    {
        testName: 'eth account, 0 txs',
        transactions: TXS,
        account: mockWalletAccount({
            deviceState: '1stTestnetAddress@device_id:0',
            descriptor: asAccountDescriptor('0xf69619a3dCAA63757A6BA0AF3628f5F6C42c50d2'),
            symbol: asNetworkSymbol('eth'),
        }),
        result: [],
    },
];

export const isPending: Record<string, WalletAccountTransaction | AccountTransaction> = {
    'Sent and confirmed transaction': {
        amount: '123',
        blockHash: '00000000000000000017277948d61a631dae6cce1d7fb501301b825599189f51',
        blockHeight: 590093,
        blockTime: 1565797979,
        descriptor: asAccountDescriptor(
            'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
        ),
        deviceState: '1stTestnetAddress@device_id:0',
        fee: '0.00002929',
        symbol: asNetworkSymbol('btc'),
        targets: [],
        tokens: [
            {
                contract: '0x0f5d2fb29fb7d3cfee444a200298f468908cc942',
                amount: '10',
                decimals: 18,
                from: '0x75e68d3b6acd23e79e395fa627ae5cae605c03d3',
                name: 'Decentraland MANA',
                symbol: 'MANA',
                to: '0x73d0385f4d8e00c5e6504c6030f47bf6212736a8',
                type: 'recv',
            },
        ],
        internalTransfers: [],
        txid: '7e58757f43015242c0efa29447bea4583336f2358fdff587b52bbe040ad8982a',
        type: 'sent',
        details: {
            vin: [
                {
                    addresses: ['tb1q4nytpy37cuz8yndtfqpau4nzsva0jh787ny3yg'],
                    isAddress: true,
                    n: 0,
                    sequence: 4294967294,
                    txid: 'c894b064beb2f9be4b0d64cffcd89da2e8dc6decac399f5617323a303e07e4e1',
                    value: '80720012',
                },
            ],
            vout: [
                {
                    addresses: ['tb1q4s560ew83wcd6lcjg7uku9qlx4p6gwh74q4jap'],
                    hex: '0014ac29a7e5c78bb0dd7f1247b96e141f3543a43afe',
                    isAddress: true,
                    n: 0,
                    value: '80718868',
                },
                {
                    addresses: ['mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q'],
                    hex: '76a914a579388225827d9f2fe9014add644487808c695d88ac',
                    isAddress: true,
                    n: 1,
                    value: '1000',
                },
            ],
            size: 225,
            totalInput: '80720012',
            totalOutput: '80719868',
        },
    },
    'Received and pending transaction': {
        descriptor: asAccountDescriptor(
            'vpub5YoEd2jJofNDXriAXpt4fyX23uRhrViFG3721C1wRRKUvDS4P6St7tqFfDP4JZsRARVhaVcGvW5jerdWBVc1c3fgqZeAYt29QSTiafKdwck',
        ),
        deviceState: 'mvAmt1x3QTsSmJrR4tbPtMpYnLbi3gDEBu@912734FCB107274D3CC465EC:1',
        symbol: asNetworkSymbol('test'),
        type: 'recv',
        txid: '70ad253c25aa8a76ebcdb7fded56f2f57ec9b40967b7e79937b4f44445968c93',
        blockTime: 1665050077,
        blockHeight: -1,
        lockTime: 2349585,
        amount: '68000',
        fee: '141',
        targets: [
            {
                n: 1,
                addresses: ['tb1qdu4etzzpr3hqqkrqntpq32e8xjkeupajtarefl'],
                isAddress: true,
                amount: '68000',
                isAccountTarget: true,
            },
        ],
        tokens: [],
        internalTransfers: [],
        details: {
            vin: [
                {
                    txid: '8706ebd38ba68854681be404d2d65c151ba5f9b4367c7de93883edc311592102',
                    sequence: 4294967294,
                    n: 0,
                    addresses: ['tb1qej4prrnz7tw0f8g0duml87zks87dzl6q5rkthj'],
                    isAddress: true,
                    value: '34670643640',
                },
            ],
            vout: [
                {
                    value: '34670575499',
                    n: 0,
                    hex: '0014702701c3bd74fbea593686ea1eae555a1a20cd28',
                    addresses: ['tb1qwqnsrsaawna75kfksm4patj4tgdzpnfgmm8hnc'],
                    isAddress: true,
                },
                {
                    value: '68000',
                    n: 1,
                    hex: '00146f2b9588411c6e0058609ac208ab2734ad9e07b2',
                    addresses: ['tb1qdu4etzzpr3hqqkrqntpq32e8xjkeupajtarefl'],
                    isAddress: true,
                    isAccountOwned: true,
                },
            ],
            size: 222,
            totalInput: '34670643640',
            totalOutput: '34670643499',
        },
    },
};

export const getCardanoStakingAmount: {
    description: string;
    cardanoSpecific: NonNullable<WalletAccountTransaction['cardanoSpecific']>;
    result: string;
}[] = [
    {
        description: 'deregistration with rewards adds the refunded deposit to the rewards',
        cardanoSpecific: {
            subtype: 'stake_deregistration',
            deposit: '2',
            withdrawal: '0.140366',
        },
        result: '2.140366',
    },
    {
        description: 'deregistration without rewards is just the refunded deposit',
        cardanoSpecific: { subtype: 'stake_deregistration', deposit: '2' },
        result: '2',
    },
    {
        description: 'rewards withdrawal is the withdrawn amount',
        cardanoSpecific: { subtype: 'withdrawal', withdrawal: '0.140366' },
        result: '0.140366',
    },
    {
        description: 'registration is the paid deposit',
        cardanoSpecific: { subtype: 'stake_registration', deposit: '2' },
        result: '2',
    },
    {
        description: 'delegation moves nothing',
        cardanoSpecific: { subtype: 'stake_delegation' },
        result: '0',
    },
    {
        description: 'governance delegation moves nothing',
        cardanoSpecific: { subtype: 'governance_delegation' },
        result: '0',
    },
];

const mockCardanoStakingTx = (
    cardanoSpecific: NonNullable<WalletAccountTransaction['cardanoSpecific']>,
    fee: string,
): WalletAccountTransaction => ({
    symbol: asNetworkSymbol('ada'),
    type: 'self',
    txid: 'e0f3b5f2a3ee6d6e5b2b4a4b1a51b2ff2c1a4de0f2c9d7b7f8b1a2c3d4e5f6a7',
    deviceState: '1stTestnetAddress@device_id:0',
    descriptor: asAccountDescriptor(
        'stake_test1uzrmpvz9pv4kv3fgs3wl6vfhkbz4jm5lmxr3q0k7z0t3fzgs6f9lm',
    ),
    amount: fee,
    fee,
    targets: [],
    tokens: [],
    internalTransfers: [],
    details: { vin: [], vout: [], size: 0, totalInput: '0', totalOutput: '0' },
    cardanoSpecific,
});

export const sumTransactionsCardanoStaking: {
    description: string;
    transactions: WalletAccountTransaction[];
    result: string;
}[] = [
    {
        description: 'a registration pays the deposit',
        transactions: [
            mockCardanoStakingTx({ subtype: 'stake_registration', deposit: '2000000' }, '179537'),
        ],
        result: '-2.179537',
    },
    {
        description: 'a deregistration refunds the deposit',
        transactions: [
            mockCardanoStakingTx({ subtype: 'stake_deregistration', deposit: '2000000' }, '175489'),
        ],
        result: '1.824511',
    },
    {
        description: 'a deregistration that withdrew rewards refunds the deposit and adds them',
        transactions: [
            mockCardanoStakingTx(
                { subtype: 'stake_deregistration', deposit: '2000000', withdrawal: '140366' },
                '175489',
            ),
        ],
        result: '1.964877',
    },
];
