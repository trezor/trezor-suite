import { testMocks } from '@suite-common/test-utils';
import { transactionsInitialState } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { type ExportData } from '#src/utils/wallet/exportTransactionsUtils';

import {
    type ExportTransactionsThunkDeps,
    type ExportTransactionsThunkParams,
    type ExportTransactionsThunkState,
    exportTransactionsThunk,
} from './exportTransactionsActions';
import { mockInitialAppState } from '../../../mocks/mockInitialAppState';

const mockFormatData = jest.fn();

jest.mock('#src/utils/wallet/exportTransactionsUtils', () => ({
    ...jest.requireActual('#src/utils/wallet/exportTransactionsUtils'),
    formatData: (data: ExportData) => mockFormatData(data),
}));

const btcAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const ethAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });

const mockTransaction = (
    account: typeof btcAccount,
    transaction: Partial<WalletAccountTransaction>,
) =>
    testMocks.getWalletTransaction({
        descriptor: account.descriptor,
        deviceState: account.deviceState,
        symbol: account.symbol,
        ...transaction,
    });

const state: ExportTransactionsThunkState = {
    ...mockInitialAppState,
    metadata: {
        ...mockInitialAppState.metadata,
        providers: [],
        selectedProvider: { labels: '', passwords: '' },
    },
    wallet: {
        ...mockInitialAppState.wallet,
        transactions: {
            ...transactionsInitialState,
            transactions: {
                [btcAccount.key]: [
                    mockTransaction(btcAccount, { txid: 'btc-old', type: 'recv', blockTime: 100 }),
                    mockTransaction(btcAccount, { txid: 'btc-new', type: 'sent', blockTime: 300 }),
                ],
                [ethAccount.key]: [
                    mockTransaction(ethAccount, { txid: 'eth-mid', type: 'recv', blockTime: 200 }),
                ],
            },
        },
    },
};

const runExport = async (params: Partial<ExportTransactionsThunkParams>) => {
    const extra: ExportTransactionsThunkDeps = { services: { saveAs: jest.fn() } };
    const getState = () => state;
    const { dispatch } = createMockDispatch({ getState, extra });

    mockFormatData.mockResolvedValue(new Blob());

    await exportTransactionsThunk({
        accounts: [
            { account: btcAccount, defaultName: 'Bitcoin #1' },
            { account: ethAccount, defaultName: 'Ethereum #1' },
        ],
        type: 'csv',
        searchQuery: '',
        ...params,
    })(dispatch, getState, extra);

    const data: ExportData = mockFormatData.mock.calls.at(-1)?.[0];

    return { data, saveAs: extra.services.saveAs };
};

describe(exportTransactionsThunk.typePrefix, () => {
    it('exports every account under the name of the wallet, newest first', async () => {
        const { data, saveAs } = await runExport({ walletName: 'My Trezor' });

        expect(data.name).toBe('My Trezor');
        expect(data.symbol).toBeUndefined();
        expect(
            data.transactions.map(({ transaction, accountName }) => [
                transaction.txid,
                transaction.symbol,
                accountName,
            ]),
        ).toEqual([
            ['btc-new', 'btc', 'Bitcoin #1'],
            ['eth-mid', 'eth', 'Ethereum #1'],
            ['btc-old', 'btc', 'Bitcoin #1'],
        ]);
        expect(saveAs).toHaveBeenCalledWith(
            expect.any(Blob),
            expect.stringMatching(/^My_Trezor_\d{8}T\d{6}\.csv$/),
        );
    });

    it('exports only what the filters and the search leave', async () => {
        const { data } = await runExport({
            walletName: 'My Trezor',
            filters: [{ kind: 'type', displayKind: 'received' }],
            searchQuery: 'btc-',
        });

        expect(data.transactions.map(({ transaction }) => transaction.txid)).toEqual(['btc-old']);
    });

    it('keeps one account named after itself and on its own network', async () => {
        const { data, saveAs } = await runExport({
            accounts: [{ account: ethAccount, defaultName: 'Ethereum #1' }],
            type: 'json',
        });

        expect(data.name).toBe('Ethereum #1');
        expect(data.symbol).toBe('eth');
        expect(data.transactions.map(({ transaction }) => transaction.txid)).toEqual(['eth-mid']);
        expect(saveAs).toHaveBeenCalledWith(
            expect.any(Blob),
            expect.stringMatching(/^Ethereum_1_\d{8}T\d{6}\.json$/),
        );
    });
});
