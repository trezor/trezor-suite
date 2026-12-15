import '@suite-common/test-utils/globalOverrides';

import { fireEvent, screen, waitFor } from '@testing-library/react';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import {
    type FetchAllTransactionsForAccount,
    type FetchTransactionsPage,
    type TransactionRetrieverDep,
    createTransactionRetriever,
    selectAccountByKey,
    selectAccountTransactionsFetchStatus,
    selectAccountsTransactions,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock, toGetter } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { type ExportTransactionsThunkDeps } from '#src/actions/wallet/exportTransactionsActions';
import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { ExportAction } from './ExportAction';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const btcAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const ethAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });

const mockTransaction = (account: Account, txid: string) =>
    testMocks.getWalletTransaction({
        descriptor: account.descriptor,
        deviceState: account.deviceState,
        symbol: account.symbol,
        txid,
    });

type Services = DesktopAnalyticsDep &
    TransactionRetrieverDep &
    ExportTransactionsThunkDeps['services'];

type RenderExportActionParams = {
    accounts: Account[];
    loadedAccountKeys: AccountKey[];
    walletName?: string;
};

const renderExportAction = ({
    accounts,
    loadedAccountKeys,
    walletName,
}: RenderExportActionParams) => {
    const analytics = mockDesktopAnalytics();
    const saveAs = mock<Services['saveAs']>();
    const fetchAllTransactionsForAccount = mock<FetchAllTransactionsForAccount>(() =>
        Promise.resolve([]),
    );
    const fetchTransactionsPage = mock<FetchTransactionsPage>(() =>
        Promise.resolve('ALREADY_FETCHED'),
    );

    const { services } = createTestCompositionRoot<WithServices<Services>, MockSuiteState>({
        services: store => ({
            analytics,
            saveAs,
            // The real retriever, so the test covers which accounts an export fetches.
            transactionRetriever: createTransactionRetriever({
                fetchTransactionsPage,
                fetchAllTransactionsForAccount,
                getAccount: toGetter(store.getState, selectAccountByKey),
                getTransactionsFetchStatus: toGetter(
                    store.getState,
                    selectAccountTransactionsFetchStatus,
                ),
                getAccountsTransactions: toGetter(store.getState, selectAccountsTransactions),
            }),
        }),
        preloadedState: {
            ...mockInitialAppState,
            metadata: {
                ...mockInitialAppState.metadata,
                providers: [],
                selectedProvider: { labels: '', passwords: '' },
            },
            wallet: {
                ...mockInitialAppState.wallet,
                accounts: [btcAccount, ethAccount],
                transactions: {
                    ...transactionsInitialState,
                    transactions: {
                        [btcAccount.key]: [mockTransaction(btcAccount, 'btc-txid')],
                        [ethAccount.key]: [mockTransaction(ethAccount, 'eth-txid')],
                    },
                    fetchStatusDetail: Object.fromEntries(
                        loadedAccountKeys.map(accountKey => [
                            accountKey,
                            { status: 'idle', error: null, areAllTransactionsLoaded: true },
                        ]),
                    ),
                },
            },
        },
    });

    renderWithProviders(
        services,
        <ExportAction accounts={accounts} searchQuery="" walletName={walletName} />,
    );

    return { analytics, saveAs, fetchAllTransactionsForAccount, fetchTransactionsPage };
};

const exportAs = (type: 'csv' | 'pdf' | 'json') => {
    fireEvent.click(screen.getByTestId('@wallet/accounts/export-transactions/dropdown'));
    fireEvent.click(screen.getByTestId(`@wallet/accounts/export-transactions/${type}`));
};

describe(ExportAction.name, () => {
    it('fetches nothing for accounts whose history is already whole', async () => {
        const { saveAs, fetchAllTransactionsForAccount, fetchTransactionsPage } =
            renderExportAction({
                accounts: [btcAccount, ethAccount],
                loadedAccountKeys: [btcAccount.key, ethAccount.key],
                walletName: 'My Trezor',
            });

        exportAs('json');

        await waitFor(() => expect(saveAs).toHaveBeenCalledTimes(1));
        expect(saveAs).toHaveBeenCalledWith(
            expect.any(Blob),
            expect.stringMatching(/^My_Trezor_\d{8}T\d{6}\.json$/),
        );
        expect(fetchAllTransactionsForAccount).not.toHaveBeenCalled();
        expect(fetchTransactionsPage).not.toHaveBeenCalled();
    });

    it('loads the rest of an account that is not whole yet before it exports', async () => {
        const { saveAs, fetchAllTransactionsForAccount } = renderExportAction({
            accounts: [btcAccount, ethAccount],
            loadedAccountKeys: [btcAccount.key],
            walletName: 'My Trezor',
        });

        exportAs('json');

        await waitFor(() => expect(saveAs).toHaveBeenCalledTimes(1));
        expect(fetchAllTransactionsForAccount.mock.calls).toEqual([
            [{ accountKey: ethAccount.key, noLoading: true }],
        ]);
    });

    it('reports the network of a single account export', async () => {
        const single = renderExportAction({
            accounts: [btcAccount],
            loadedAccountKeys: [btcAccount.key],
        });

        exportAs('json');

        await waitFor(() => expect(single.saveAs).toHaveBeenCalledTimes(1));
        expect(single.analytics.report).toHaveBeenCalledWith({
            type: events.accountsTransactionsExportEvent.name,
            payload: { format: 'json', symbol: 'btc' },
        });
    });

    it('does not report an export across networks, which has no network to name', async () => {
        const { analytics, saveAs } = renderExportAction({
            accounts: [btcAccount, ethAccount],
            loadedAccountKeys: [btcAccount.key, ethAccount.key],
            walletName: 'My Trezor',
        });

        exportAs('json');

        await waitFor(() => expect(saveAs).toHaveBeenCalledTimes(1));
        expect(analytics.report).not.toHaveBeenCalled();
    });
});
