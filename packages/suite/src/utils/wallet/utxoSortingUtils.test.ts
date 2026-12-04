import { type ExposedAddresses } from '@suite-common/key-exposure';
import { testMocks } from '@suite-common/test-utils';
import { type UtxoSorting } from '@suite-common/wallet-types';

import { sortUtxos } from './utxoSortingUtils';

const UTXOS = [
    testMocks.getUtxo({ amount: '1', blockHeight: undefined, txid: 'txid1', vout: 0 }),
    testMocks.getUtxo({ amount: '2', blockHeight: undefined, txid: 'txid2', vout: 1 }),
    testMocks.getUtxo({ amount: '2', blockHeight: 1, txid: 'txid2', vout: 0 }),
    testMocks.getUtxo({ amount: '2', blockHeight: 2, txid: 'txid3', vout: 0 }),
];

const ACCOUNT_TRANSACTIONS = [
    testMocks.getWalletTransaction({ txid: 'txid1', blockTime: undefined }),
    testMocks.getWalletTransaction({ txid: 'txid2', blockTime: 1 }),
    testMocks.getWalletTransaction({ txid: 'txid3', blockTime: 2 }),
];

const findTx = (txid: string) => ACCOUNT_TRANSACTIONS.find(tx => tx.txid === txid);

const NO_EXPOSED_ADDRESSES: ExposedAddresses = {};

const EXPOSED_ADDRESS = 'tb1qexposed';
const PROTECTED_ADDRESS = 'tb1qprotected';

describe(sortUtxos.name, () => {
    it('sorts UTXOs by newest first', () => {
        const sortedUtxos = sortUtxos({
            utxos: UTXOS,
            utxoSorting: 'newestFirst',
            accountTransactions: ACCOUNT_TRANSACTIONS,
            exposedAddresses: NO_EXPOSED_ADDRESSES,
        });
        expect(
            sortedUtxos.map(it => [
                it.blockHeight ?? findTx(it.txid)?.blockTime,
                `${it.txid}:${it.vout}`, // for stable sorting
            ]),
        ).toEqual([
            [2, 'txid3:0'],
            [1, 'txid2:1'],
            [1, 'txid2:0'],
            [undefined, 'txid1:0'],
        ]);
    });

    it('sorts UTXOs by oldest first', () => {
        const sortedUtxos = sortUtxos({
            utxos: UTXOS,
            utxoSorting: 'oldestFirst',
            accountTransactions: ACCOUNT_TRANSACTIONS,
            exposedAddresses: NO_EXPOSED_ADDRESSES,
        });
        expect(
            sortedUtxos.map(it => [
                it.blockHeight ?? findTx(it.txid)?.blockTime,
                `${it.txid}:${it.vout}`, // for stable sorting
            ]),
        ).toEqual([
            [undefined, 'txid1:0'],
            [1, 'txid2:0'],
            [1, 'txid2:1'],
            [2, 'txid3:0'],
        ]);
    });

    it('sorts by size, largest first', () => {
        const sortedUtxos = sortUtxos({
            utxos: UTXOS.slice(0, 2),
            utxoSorting: 'largestFirst',
            accountTransactions: ACCOUNT_TRANSACTIONS,
            exposedAddresses: NO_EXPOSED_ADDRESSES,
        });
        expect(sortedUtxos.map(it => it.amount)).toEqual(['2', '1']);
    });

    it('sorts by size, smallest first', () => {
        const sortedUtxos = sortUtxos({
            utxos: UTXOS.slice(0, 2),
            utxoSorting: 'smallestFirst',
            accountTransactions: ACCOUNT_TRANSACTIONS,
            exposedAddresses: NO_EXPOSED_ADDRESSES,
        });
        expect(sortedUtxos.map(it => it.amount)).toEqual(['1', '2']);
    });

    it('sorts by secondary sorting by `txid` and `vout` in case of same values', () => {
        const sortedUtxos = sortUtxos({
            utxos: UTXOS.slice(1, 4),
            utxoSorting: 'smallestFirst',
            accountTransactions: ACCOUNT_TRANSACTIONS,
            exposedAddresses: NO_EXPOSED_ADDRESSES,
        });
        expect(sortedUtxos.map(it => `${it.txid}:${it.vout}`)).toEqual([
            'txid2:0',
            'txid2:1',
            'txid3:0',
        ]);
    });

    it('sorts UTXOs on exposed addresses first', () => {
        const exposedUtxo = testMocks.getUtxo({
            address: EXPOSED_ADDRESS,
            txid: 'txid3',
            vout: 0,
        });
        const protectedUtxos = [
            testMocks.getUtxo({ address: PROTECTED_ADDRESS, txid: 'txid1', vout: 0 }),
            testMocks.getUtxo({ address: PROTECTED_ADDRESS, txid: 'txid2', vout: 0 }),
        ];

        const sortedUtxos = sortUtxos({
            utxos: [...protectedUtxos, exposedUtxo],
            utxoSorting: 'exposedFirst',
            accountTransactions: ACCOUNT_TRANSACTIONS,
            exposedAddresses: { [EXPOSED_ADDRESS]: 'spent-from' },
        });

        expect(sortedUtxos.map(it => `${it.address}:${it.txid}`)).toEqual([
            `${EXPOSED_ADDRESS}:txid3`,
            // Within each group the stable secondary sort by txid then vout still applies.
            `${PROTECTED_ADDRESS}:txid2`,
            `${PROTECTED_ADDRESS}:txid1`,
        ]);
    });

    it('returns the original array for a sorting it does not know', () => {
        const sortedUtxos = sortUtxos({
            utxos: UTXOS,
            utxoSorting: 'sortingFromANewerBuild' as UtxoSorting,
            accountTransactions: ACCOUNT_TRANSACTIONS,
            exposedAddresses: NO_EXPOSED_ADDRESSES,
        });

        expect(sortedUtxos).toEqual(UTXOS);
    });

    it('returns the original array if utxoSorting is undefined', () => {
        const sortedUtxos = sortUtxos({
            utxos: UTXOS,
            utxoSorting: undefined,
            accountTransactions: ACCOUNT_TRANSACTIONS,
            exposedAddresses: NO_EXPOSED_ADDRESSES,
        });
        expect(sortedUtxos).toEqual(UTXOS);
    });
});
