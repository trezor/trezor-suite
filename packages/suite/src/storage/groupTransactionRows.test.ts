import { testMocks } from '@suite-common/test-utils';
import { createAccountKey } from '@suite-common/wallet-types';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { groupTransactionRows } from './groupTransactionRows';

const account = {
    descriptor: asAccountDescriptor('descriptor'),
    symbol: asNetworkSymbol('btc'),
    deviceState: '1stTestnetAddress@device_id:0',
} as const;
const accountKey = createAccountKey({
    accountDescriptor: account.descriptor,
    networkSymbol: account.symbol,
    deviceStaticSessionId: account.deviceState,
});

const getRow = (txid: string, order: number, rowAccount = account) => ({
    tx: testMocks.getWalletTransaction({ ...rowAccount, txid }),
    order,
});

const getTxids = (rows: Parameters<typeof groupTransactionRows>[0]) =>
    Array.from(
        groupTransactionRows(rows).get(accountKey)?.transactions ?? [],
        transaction => transaction?.txid,
    );

describe(groupTransactionRows, () => {
    it('restores the slots from rows in any order', () => {
        expect(getTxids([getRow('b', 1), getRow('c', 2), getRow('a', 0)])).toEqual(['a', 'b', 'c']);
    });

    it('puts the prepended transactions first', () => {
        const rows = [getRow('newest', -2), getRow('newer', -1), getRow('a', 0), getRow('b', 1)];

        expect(getTxids(rows)).toEqual(['newest', 'newer', 'a', 'b']);
        expect(groupTransactionRows(rows).get(accountKey)?.firstOrder).toBe(-2);
    });

    it('keeps the slots of pages that were not fetched empty', () => {
        expect(getTxids([getRow('c', 2), getRow('d', 3)])).toEqual([
            undefined,
            undefined,
            'c',
            'd',
        ]);
        expect(getTxids([getRow('new', -1), getRow('c', 2)])).toEqual([
            'new',
            undefined,
            undefined,
            'c',
        ]);
    });

    it('keeps the last of the rows that claim one slot and reports the conflict', () => {
        const rows = [getRow('a', 0), getRow('b', 0)];

        expect(getTxids(rows)).toEqual(['b']);
        expect(groupTransactionRows(rows).get(accountKey)?.hasSlotConflict).toBe(true);
        expect(groupTransactionRows([getRow('a', 0)]).get(accountKey)?.hasSlotConflict).toBe(false);
    });

    it('numbers each account on its own', () => {
        const otherAccount = { ...account, descriptor: asAccountDescriptor('other') };
        const rows = [getRow('a', 0), getRow('other-new', -1, otherAccount)];

        expect(getTxids(rows)).toEqual(['a']);
    });
});
