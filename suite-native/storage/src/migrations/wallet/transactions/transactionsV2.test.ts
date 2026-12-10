import { migrateTransactionsBnbToBsc } from './v2';

describe('migrateTransactionsBnbToBsc', () => {
    it('renames bnb account keys and transaction symbols to bsc', () => {
        const oldTransactions = {
            'device-bnb-0': [{ symbol: 'bnb', txid: 'tx-bnb-1' }],
            'device-btc-0': [{ symbol: 'btc', txid: 'tx-btc-1' }],
        };

        expect(migrateTransactionsBnbToBsc(oldTransactions)).toEqual({
            'device-bsc-0': [{ symbol: 'bsc', txid: 'tx-bnb-1' }],
            'device-btc-0': [{ symbol: 'btc', txid: 'tx-btc-1' }],
        });
    });

    it('preserves null and undefined pagination placeholders without throwing', () => {
        const oldTransactions = {
            'device-btc-0': [{ symbol: 'btc' }, null, undefined, { symbol: 'btc' }],
            'device-bnb-0': [null, { symbol: 'bnb' }],
        };

        expect(migrateTransactionsBnbToBsc(oldTransactions)).toEqual({
            'device-btc-0': [{ symbol: 'btc' }, null, undefined, { symbol: 'btc' }],
            'device-bsc-0': [null, { symbol: 'bsc' }],
        });
    });
});
