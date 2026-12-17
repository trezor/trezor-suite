import { testMocks } from '@suite-common/test-utils';
import { type SearchAccountLabels } from '@suite-common/transaction-search';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type TransactionFilter,
    type TransactionFilterOption,
    addTransactionFilter,
    getDateFilterBounds,
    getTransactionFilterId,
    hasTransactionFilter,
    isTransactionSearchActive,
    removeTransactionFilter,
    searchAccountTransactions,
    suggestTransactionFilters,
    toggleTransactionFilter,
} from './transactionFilters';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const USDC_CONTRACT = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48';
const RECIPIENT_ADDRESS = 'bc1qannfxke2tfd4l7vhepehpvt05y83v3qsf6nfkk';

// Noon, so the days around it stay the same days in any time zone the tests run in.
const NOW = new Date(2026, 11, 15, 12).getTime();
const DAY_SECONDS = 24 * 60 * 60;
const NOW_SECONDS = NOW / 1000;

const NO_LABELS: SearchAccountLabels = {
    accountLabel: null,
    outputLabels: new Map(),
    addressLabels: new Map(),
};

const btcAccount = mockWalletAccount({ symbol: BTC });
const ethAccount = mockWalletAccount({ symbol: ETH });

const usdcTransfer = {
    type: 'sent' as const,
    standard: 'ERC20' as const,
    from: ethAccount.descriptor,
    to: '0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45',
    contract: USDC_CONTRACT.toLowerCase(),
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    amount: '5000000',
};

const received = testMocks.getWalletTransaction({
    txid: 'received',
    type: 'recv',
    blockTime: NOW_SECONDS - 3600,
});
const sentLastWeek = testMocks.getWalletTransaction({
    txid: 'sent-last-week',
    type: 'sent',
    blockTime: NOW_SECONDS - 5 * DAY_SECONDS,
    targets: [{ n: 0, addresses: [RECIPIENT_ADDRESS], isAddress: true, amount: '1000' }],
});
const failedLastYear = testMocks.getWalletTransaction({
    txid: 'failed-last-year',
    type: 'failed',
    blockTime: NOW_SECONDS - 400 * DAY_SECONDS,
});
const pending = testMocks.getWalletTransaction({
    txid: 'pending',
    type: 'sent',
    blockHeight: 0,
    blockTime: undefined,
});
const btcTransactions = [pending, received, sentLastWeek, failedLastYear];

const ethSent = testMocks.getWalletTransaction({
    txid: 'eth-sent',
    symbol: ETH,
    type: 'sent',
    amount: '1000000000000000000',
    blockTime: NOW_SECONDS - 3600,
});
const usdcSent = testMocks.getWalletTransaction({
    txid: 'usdc-sent',
    symbol: ETH,
    type: 'sent',
    amount: '0',
    targets: [],
    tokens: [usdcTransfer],
    blockTime: NOW_SECONDS - 7200,
});
const ethTransactions = [ethSent, usdcSent];

type SearchParams = {
    filters?: TransactionFilter[];
    searchQuery?: string;
    labels?: SearchAccountLabels;
};

const txidsOf = (transactions: WalletAccountTransaction[]) => transactions.map(({ txid }) => txid);

const searchBtc = ({ filters = [], searchQuery = '', labels = NO_LABELS }: SearchParams) =>
    txidsOf(
        searchAccountTransactions({
            account: btcAccount,
            transactions: btcTransactions,
            labels,
            filters,
            searchQuery,
            now: NOW,
        }),
    );

const searchEth = ({ filters = [], searchQuery = '', labels = NO_LABELS }: SearchParams) =>
    txidsOf(
        searchAccountTransactions({
            account: ethAccount,
            transactions: ethTransactions,
            labels,
            filters,
            searchQuery,
            now: NOW,
        }),
    );

describe('transaction filter list', () => {
    const sent: TransactionFilter = { kind: 'type', displayKind: 'sent' };
    const receivedType: TransactionFilter = { kind: 'type', displayKind: 'received' };
    const pendingStatus: TransactionFilter = { kind: 'status', status: 'pending' };
    const failedStatus: TransactionFilter = { kind: 'status', status: 'failed' };

    it('keeps several values of a kind and ignores one added twice', () => {
        const filters = addTransactionFilter(addTransactionFilter([sent], receivedType), sent);

        expect(filters).toEqual([sent, receivedType]);
    });

    it('replaces the value of a kind that holds one value at a time', () => {
        expect(addTransactionFilter([sent, pendingStatus], failedStatus)).toEqual([
            sent,
            failedStatus,
        ]);
        expect(
            addTransactionFilter([{ kind: 'date', preset: 'today' }], {
                kind: 'date',
                range: { from: 1, to: 2 },
            }),
        ).toEqual([{ kind: 'date', range: { from: 1, to: 2 } }]);
    });

    it('removes and toggles a filter', () => {
        expect(removeTransactionFilter([sent, receivedType], sent)).toEqual([receivedType]);
        expect(toggleTransactionFilter([sent], sent)).toEqual([]);
        expect(toggleTransactionFilter([sent], receivedType)).toEqual([sent, receivedType]);
        expect(hasTransactionFilter([sent], receivedType)).toBe(false);
    });

    it('takes an EVM token for the same asset whatever the case of its contract', () => {
        expect(
            getTransactionFilterId({
                kind: 'asset',
                networkSymbol: ETH,
                contractAddress: USDC_CONTRACT,
            }),
        ).toBe(
            getTransactionFilterId({
                kind: 'asset',
                networkSymbol: ETH,
                contractAddress: USDC_CONTRACT.toLowerCase(),
            }),
        );
    });

    it('is active with a filter or with a search text', () => {
        expect(isTransactionSearchActive([], '  ')).toBe(false);
        expect(isTransactionSearchActive([sent], '')).toBe(true);
        expect(isTransactionSearchActive([], 'abc')).toBe(true);
    });
});

describe(getDateFilterBounds.name, () => {
    const startOfToday = new Date(2026, 11, 15).getTime() / 1000;

    it.each([
        ['today', startOfToday],
        ['last7Days', startOfToday - 6 * DAY_SECONDS],
        ['last30Days', startOfToday - 29 * DAY_SECONDS],
        ['thisYear', new Date(2026, 0, 1).getTime() / 1000],
    ] as const)('starts %s at its first day and leaves the end open', (preset, from) => {
        expect(getDateFilterBounds({ filter: { kind: 'date', preset }, now: NOW })).toEqual({
            from,
            to: Infinity,
        });
    });

    it('covers both days of a custom range whole', () => {
        const range = {
            from: new Date(2026, 11, 1, 15).getTime(),
            to: new Date(2026, 11, 2, 9).getTime(),
        };

        expect(getDateFilterBounds({ filter: { kind: 'date', range }, now: NOW })).toEqual({
            from: new Date(2026, 11, 1).getTime() / 1000,
            to: new Date(2026, 11, 3).getTime() / 1000 - 1,
        });
    });
});

describe(searchAccountTransactions.name, () => {
    it('returns everything without filters and text', () => {
        expect(searchBtc({})).toEqual([
            'pending',
            'received',
            'sent-last-week',
            'failed-last-year',
        ]);
    });

    it('filters by the type the rows show', () => {
        expect(searchBtc({ filters: [{ kind: 'type', displayKind: 'received' }] })).toEqual([
            'received',
        ]);
        expect(searchBtc({ filters: [{ kind: 'type', displayKind: 'failed' }] })).toEqual([
            'failed-last-year',
        ]);
    });

    it('takes values of one kind as alternatives', () => {
        expect(
            searchBtc({
                filters: [
                    { kind: 'type', displayKind: 'received' },
                    { kind: 'type', displayKind: 'failed' },
                ],
            }),
        ).toEqual(['received', 'failed-last-year']);
    });

    it('requires every kind to hold', () => {
        expect(
            searchBtc({
                filters: [
                    { kind: 'type', displayKind: 'sent' },
                    { kind: 'status', status: 'confirmed' },
                ],
            }),
        ).toEqual(['sent-last-week']);
    });

    it('filters by status', () => {
        expect(searchBtc({ filters: [{ kind: 'status', status: 'pending' }] })).toEqual([
            'pending',
        ]);
        expect(searchBtc({ filters: [{ kind: 'status', status: 'confirmed' }] })).toEqual([
            'received',
            'sent-last-week',
        ]);
        expect(searchBtc({ filters: [{ kind: 'status', status: 'failed' }] })).toEqual([
            'failed-last-year',
        ]);
    });

    it('filters by a date preset, counting a pending transaction without a time as now', () => {
        expect(searchBtc({ filters: [{ kind: 'date', preset: 'today' }] })).toEqual([
            'pending',
            'received',
        ]);
        expect(searchBtc({ filters: [{ kind: 'date', preset: 'last7Days' }] })).toEqual([
            'pending',
            'received',
            'sent-last-week',
        ]);
    });

    it('filters by a custom range of days', () => {
        const range = { from: NOW - 6 * DAY_SECONDS * 1000, to: NOW - 4 * DAY_SECONDS * 1000 };

        expect(searchBtc({ filters: [{ kind: 'date', range }] })).toEqual(['sent-last-week']);
    });

    it('filters by account and network', () => {
        const otherAccountKey = mockAccountKey({ descriptor: 'otherAccount' });

        expect(
            searchBtc({ filters: [{ kind: 'account', accountKey: btcAccount.key }] }),
        ).toHaveLength(btcTransactions.length);
        expect(searchBtc({ filters: [{ kind: 'account', accountKey: otherAccountKey }] })).toEqual(
            [],
        );
        expect(searchBtc({ filters: [{ kind: 'network', networkSymbol: ETH }] })).toEqual([]);
        expect(searchEth({ filters: [{ kind: 'network', networkSymbol: ETH }] })).toEqual([
            'eth-sent',
            'usdc-sent',
        ]);
    });

    it('filters by the asset a transaction moves', () => {
        expect(searchEth({ filters: [{ kind: 'asset', networkSymbol: ETH }] })).toEqual([
            'eth-sent',
        ]);
        expect(
            searchEth({
                filters: [{ kind: 'asset', networkSymbol: ETH, contractAddress: USDC_CONTRACT }],
            }),
        ).toEqual(['usdc-sent']);
        expect(searchEth({ filters: [{ kind: 'asset', networkSymbol: BTC }] })).toEqual([]);
    });

    it('filters by labels of outputs and of target addresses', () => {
        const labels: SearchAccountLabels = {
            accountLabel: null,
            outputLabels: new Map([['received', new Map([['0', 'Salary']])]]),
            addressLabels: new Map([[RECIPIENT_ADDRESS, 'Landlord']]),
        };

        expect(searchBtc({ labels, filters: [{ kind: 'labelled', isLabelled: true }] })).toEqual([
            'received',
            'sent-last-week',
        ]);
        expect(searchBtc({ labels, filters: [{ kind: 'labelled', isLabelled: false }] })).toEqual([
            'pending',
            'failed-last-year',
        ]);
    });

    it('searches the text in what the filters leave', () => {
        expect(
            searchBtc({
                filters: [{ kind: 'status', status: 'confirmed' }],
                searchQuery: 'sent-last',
            }),
        ).toEqual(['sent-last-week']);
        expect(
            searchBtc({
                filters: [{ kind: 'status', status: 'failed' }],
                searchQuery: 'sent-last',
            }),
        ).toEqual([]);
    });
});

describe(suggestTransactionFilters.name, () => {
    const options: TransactionFilterOption[] = [
        { filter: { kind: 'network', networkSymbol: BTC }, label: 'Bitcoin' },
        { filter: { kind: 'asset', networkSymbol: BTC }, label: 'BTC', description: 'Bitcoin' },
        { filter: { kind: 'type', displayKind: 'sent' }, label: 'Sent' },
        { filter: { kind: 'status', status: 'pending' }, label: 'Pending' },
    ];

    it('suggests the filters whose names hold the typed word', () => {
        expect(suggestTransactionFilters(options, ' bitc ').map(({ label }) => label)).toEqual([
            'Bitcoin',
            'BTC',
        ]);
        expect(suggestTransactionFilters(options, 'PEND').map(({ label }) => label)).toEqual([
            'Pending',
        ]);
    });

    it('suggests nothing for a single character or an unknown word', () => {
        expect(suggestTransactionFilters(options, 's')).toEqual([]);
        expect(suggestTransactionFilters(options, 'zzz')).toEqual([]);
    });
});
