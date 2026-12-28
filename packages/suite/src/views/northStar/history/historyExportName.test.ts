import { type AccountKey } from '@suite-common/wallet-types';

import { type TransactionFilter } from '#src/utils/wallet/transactionFilters';

import { getHistoryExportName } from './historyExportName';

const MAIN_KEY = 'main-btc' as AccountKey;
const SAVINGS_KEY = 'savings-btc' as AccountKey;
const SAVINGS_ETH_KEY = 'savings-eth' as AccountKey;

const multichainAccounts = [
    { name: 'Main', allAccountKeys: [MAIN_KEY] },
    { name: 'Savings', allAccountKeys: [SAVINGS_KEY, SAVINGS_ETH_KEY] },
];

const savingsFilter: TransactionFilter = {
    kind: 'account',
    accountKey: SAVINGS_KEY,
    groupAccountKeys: [SAVINGS_KEY, SAVINGS_ETH_KEY],
};

const nameFor = (filters: TransactionFilter[]) =>
    getHistoryExportName({ walletName: 'My Trezor', filters, multichainAccounts });

describe(getHistoryExportName.name, () => {
    it('names an unfiltered export after the wallet', () => {
        expect(nameFor([])).toBe('My Trezor');
    });

    it('adds the account when the export is filtered to exactly one', () => {
        expect(nameFor([savingsFilter, { kind: 'status', status: 'confirmed' }])).toBe(
            'My Trezor Savings',
        );
    });

    it('keeps the wallet name when two accounts are filtered', () => {
        expect(nameFor([savingsFilter, { kind: 'account', accountKey: MAIN_KEY }])).toBe(
            'My Trezor',
        );
    });

    it('keeps the wallet name for an account it does not know', () => {
        expect(nameFor([{ kind: 'account', accountKey: 'gone' as AccountKey }])).toBe('My Trezor');
    });
});
