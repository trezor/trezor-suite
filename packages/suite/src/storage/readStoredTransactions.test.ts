import { testMocks } from '@suite-common/test-utils';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';

import { readStoredTransactions } from './readStoredTransactions';
import { createInMemoryDbMock } from '../../mocks/createInMemoryDbMock';

const createSuiteDb = () => createInMemoryDbMock({ dispatch: jest.fn(), reloadApp: jest.fn() });

const createRows = (count: number) =>
    Array.from({ length: count }, (_, order) => ({
        tx: testMocks.getWalletTransaction({ txid: `${order}`.padStart(6, '0') }),
        order,
    }));

describe(readStoredTransactions.name, () => {
    it.each([
        ['an empty history', 0],
        ['a history that fits in one batch', 3],
        ['a history of exactly two batches', 500],
        ['a history that ends within a batch', 260],
    ])('reads %s whole', async (_, count) => {
        const db = createSuiteDb();
        const rows = createRows(count);
        await db.addItems('txs', rows);

        expect((await readStoredTransactions(db)).txs).toEqual(rows);
    });

    it('reads one state of the storage, even when it is written to meanwhile', async () => {
        const db = createSuiteDb();
        const rows = createRows(260);
        await db.addItems('txs', rows);

        const reading = readStoredTransactions(db);
        // The last one, so it comes in the second batch.
        const { deviceState, descriptor, txid, type } = rows[259]!.tx;
        const removing = db.removeItemByPK('txs', [deviceState, descriptor, txid, type] as never);

        expect((await reading).txs).toEqual(rows);
        await removing;
        expect((await readStoredTransactions(db)).txs).toEqual(rows.slice(0, -1));
    });

    it('reads which transactions are marked as not scam', async () => {
        const db = createSuiteDb();
        await db.addItem('phishing', ['txid'], mockAccountKey());

        expect((await readStoredTransactions(db)).phishing).toEqual([
            { key: mockAccountKey(), value: ['txid'] },
        ]);
    });
});
