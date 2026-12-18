import { migrateTransactionsDeprecateNetworks } from './v3';

describe('migrateTransactionsDeprecateNetworks', () => {
    it('removes transactions belonging to deprecated networks and keeps supported ones', () => {
        const oldTransactions = {
            'device-dash-0': [{ symbol: 'dash' }],
            'device-btg-0': [{ symbol: 'btg' }],
            'device-btc-0': [{ symbol: 'btc' }],
        };

        expect(migrateTransactionsDeprecateNetworks(oldTransactions)).toEqual({
            'device-btc-0': [{ symbol: 'btc' }],
        });
    });

    it('drops deprecated and placeholder-only accounts while keeping null placeholders for retained ones', () => {
        const oldTransactions = {
            'device-dash-0': [null, { symbol: 'dash' }],
            'device-btc-empty-0': [null],
            'device-btc-0': [null, { symbol: 'btc' }],
        };

        expect(migrateTransactionsDeprecateNetworks(oldTransactions)).toEqual({
            'device-btc-0': [null, { symbol: 'btc' }],
        });
    });
});
