import '@suite-common/test-utils/globalOverrides';

import { type ComponentProps } from 'react';

import { type UnknownAction } from '@reduxjs/toolkit';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { messages } from '@suite/intl';
import { mockNetworkIcon } from '@suite-common/networks/mocks';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import {
    type TransactionRetrieverDep,
    prepareWalletSettingsReducer,
    setSuspiciousTransactionsFilter,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { type TransactionItem } from '#src/components/wallet/TransactionItem/TransactionItem';
import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { MultiAccountTransactionList } from './MultiAccountTransactionList';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

type TransactionItemProps = ComponentProps<typeof TransactionItem>;

// The rows are drawn elsewhere; the test asks which rows the list draws, and with what.
jest.mock('#src/components/wallet/TransactionItem/TransactionItem', () => ({
    TransactionItem: ({ transaction, network, isAccountShown }: TransactionItemProps) => (
        <div
            data-testid="row"
            data-network={network.symbol}
            data-account-shown={String(isAccountShown === true)}
        >
            {transaction.txid}
        </div>
    ),
}));

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const DAY_SECONDS = 24 * 60 * 60;
const NOW_SECONDS = Math.floor(Date.now() / 1000);

const btcAccount = mockWalletAccount({ symbol: BTC });
const ethAccount = mockWalletAccount({ symbol: ETH });

const mockTransaction = (account: Account, transaction: Partial<WalletAccountTransaction>) =>
    testMocks.getWalletTransaction({
        descriptor: account.descriptor,
        deviceState: account.deviceState,
        symbol: account.symbol,
        ...transaction,
    });

// Bitcoin's block heights are far below Ethereum's, so only the time can order the two.
const TRANSACTIONS = {
    [btcAccount.key]: [
        mockTransaction(btcAccount, {
            txid: 'btc-newest',
            type: 'recv',
            blockHeight: 900_002,
            blockTime: NOW_SECONDS - DAY_SECONDS,
        }),
        mockTransaction(btcAccount, {
            txid: 'btc-oldest',
            type: 'sent',
            blockHeight: 900_000,
            blockTime: NOW_SECONDS - 3 * DAY_SECONDS,
        }),
    ],
    [ethAccount.key]: [
        mockTransaction(ethAccount, {
            txid: 'eth-pending',
            type: 'sent',
            blockHeight: 0,
            blockTime: NOW_SECONDS - 4 * DAY_SECONDS,
        }),
        mockTransaction(ethAccount, {
            txid: 'eth-middle',
            type: 'sent',
            blockHeight: 21_000_000,
            blockTime: NOW_SECONDS - 2 * DAY_SECONDS,
        }),
    ],
};

const walletSettingsReducer = prepareWalletSettingsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadWalletSettings: mockReducer() },
});

// The search and the filters need a moment, more of it on a busy machine.
const WAIT_OPTIONS = { timeout: 5000 };

type Services = DesktopAnalyticsDep & TransactionRetrieverDep;

type RenderListParams = {
    accounts: Account[];
    symbol?: typeof BTC;
};

const renderList = ({ accounts, symbol }: RenderListParams) => {
    const transactionRetriever: TransactionRetrieverDep['transactionRetriever'] = {
        retrievePage: jest.fn(() => Promise.resolve()),
        retrieveAll: jest.fn(() => Promise.resolve()),
    };
    const preloadedState: MockSuiteState = {
        ...mockInitialAppState,
        metadata: {
            ...mockInitialAppState.metadata,
            providers: [],
            selectedProvider: { labels: '', passwords: '' },
        },
        wallet: {
            ...mockInitialAppState.wallet,
            accounts: [btcAccount, ethAccount],
            settings: { ...mockInitialAppState.wallet.settings, enabledNetworks: [BTC, ETH] },
            transactions: {
                ...transactionsInitialState,
                transactions: TRANSACTIONS,
                fetchStatusDetail: {
                    [btcAccount.key]: {
                        status: 'idle',
                        error: null,
                        areAllTransactionsLoaded: true,
                    },
                    [ethAccount.key]: {
                        status: 'idle',
                        error: null,
                        areAllTransactionsLoaded: true,
                    },
                },
            },
        },
    };
    const root = createTestCompositionRoot<WithServices<Services>, MockSuiteState>({
        services: () => ({ analytics: mockDesktopAnalytics(), transactionRetriever }),
        // Only the suspicious transactions choice changes the state in these tests.
        reducer: (
            state: Partial<MockSuiteState> = preloadedState,
            action: UnknownAction,
        ): MockSuiteState => {
            const currentState = { ...preloadedState, ...state };

            return {
                ...currentState,
                wallet: {
                    ...currentState.wallet,
                    settings: walletSettingsReducer(currentState.wallet.settings, action),
                },
            };
        },
        preloadedState,
    });

    renderWithProviders(
        { ...root.services, networks: { networkIcon: mockNetworkIcon() } },
        <MultiAccountTransactionList
            accounts={accounts}
            symbol={symbol}
            isExportable
            exportName={symbol === undefined ? 'My Trezor' : undefined}
        />,
    );

    return { ...root, transactionRetriever };
};

const getRowTxids = () => screen.getAllByTestId('row').map(row => row.textContent);

describe(MultiAccountTransactionList.name, () => {
    describe('across networks', () => {
        const accounts = [btcAccount, ethAccount];

        it('orders the networks by time, pending first, each row on its own network', () => {
            renderList({ accounts });

            expect(getRowTxids()).toEqual([
                'eth-pending',
                'btc-newest',
                'eth-middle',
                'btc-oldest',
            ]);
            expect(
                screen.getAllByTestId('row').map(row => row.getAttribute('data-network')),
            ).toEqual(['eth', 'btc', 'eth', 'btc']);
            expect(
                screen.getAllByTestId('row').every(row => row.dataset.accountShown === 'true'),
            ).toBe(true);
        });

        it('heads each day with its date alone', () => {
            renderList({ accounts });

            const dayGroup = screen.getByTestId(
                '@wallet/accounts/transaction-list/confirmed/group/0',
            );
            const [dayHeader] = Array.from(dayGroup.children);

            expect(dayHeader).toHaveTextContent(/\d{4}/);
            expect(dayHeader).not.toHaveTextContent(/BTC|ETH|\$/);
        });

        it('offers the account, network and type filters, and the export of all accounts', () => {
            renderList({ accounts });

            expect(screen.getByTestId('@wallet/accounts/filter/account')).toBeInTheDocument();
            expect(screen.getByTestId('@wallet/accounts/filter/network')).toBeInTheDocument();
            expect(screen.getByTestId('@wallet/accounts/filter/asset')).toBeInTheDocument();
            expect(screen.getByTestId('@wallet/accounts/filter/type')).toBeInTheDocument();
            expect(
                screen.getByTestId('@wallet/accounts/export-transactions/dropdown'),
            ).toBeInTheDocument();
        });

        it('keeps to the network picked in its filter, and shows it in the search bar', async () => {
            const { transactionRetriever } = renderList({ accounts });

            fireEvent.click(screen.getByTestId('@wallet/accounts/filter/network'));
            fireEvent.click(
                within(
                    screen.getByTestId('@wallet/accounts/filter/network/option/network:eth'),
                ).getByRole('checkbox'),
            );

            await waitFor(
                () => expect(getRowTxids()).toEqual(['eth-pending', 'eth-middle']),
                WAIT_OPTIONS,
            );
            expect(screen.getByTestId('@wallet/accounts/search/chip/network')).toHaveTextContent(
                'Ethereum',
            );
            expect(screen.getByTestId('@wallet/accounts/filter/network')).toHaveTextContent(
                'Ethereum',
            );
            // Every account is already whole, so the filter has nothing to fetch.
            expect(transactionRetriever.retrieveAll).not.toHaveBeenCalled();

            fireEvent.click(screen.getByTestId('@wallet/accounts/search/clear-all'));

            await waitFor(() => expect(getRowTxids()).toHaveLength(4), WAIT_OPTIONS);
        });

        it('searches the typed text across the accounts', async () => {
            renderList({ accounts });

            fireEvent.change(screen.getByTestId('@wallet/accounts/search-icon'), {
                target: { value: 'btc-' },
            });

            await waitFor(
                () => expect(getRowTxids()).toEqual(['btc-newest', 'btc-oldest']),
                WAIT_OPTIONS,
            );

            fireEvent.change(screen.getByTestId('@wallet/accounts/search-icon'), {
                target: { value: 'no such transaction' },
            });

            await waitFor(
                () =>
                    expect(
                        screen.getByText(messages.TR_NO_SEARCH_RESULTS.defaultMessage),
                    ).toBeInTheDocument(),
                WAIT_OPTIONS,
            );
        });

        it('makes one suspicious transactions choice for every network', () => {
            const { services } = renderList({ accounts });

            fireEvent.click(screen.getByTestId('@wallet/accounts/hide-scam-transactions/dropdown'));
            fireEvent.click(
                screen.getByTestId('@wallet/accounts/hide-scam-transactions/hideSuspicious'),
            );

            expect(services.store.getState().wallet.settings.suspiciousTransactionsFilter).toEqual({
                btc: 'hideSuspicious',
                eth: 'hideSuspicious',
            });
        });

        it('reads networks that differ as the default choice', () => {
            const { services } = renderList({ accounts });

            act(() => {
                services.store.dispatch(
                    setSuspiciousTransactionsFilter({ symbol: ETH, filter: 'hideSuspicious' }),
                );
            });
            // The rows are not hidden either: a choice of one network is not the choice of all.
            expect(getRowTxids()).toHaveLength(4);

            fireEvent.click(screen.getByTestId('@wallet/accounts/hide-scam-transactions/dropdown'));

            expect(
                within(
                    screen.getByTestId('@wallet/accounts/hide-scam-transactions/showAll'),
                ).getByRole('radio'),
            ).toBeChecked();
        });
    });

    describe('of one account', () => {
        it('lists the account without filters that have nothing to choose from', () => {
            renderList({ accounts: [btcAccount], symbol: BTC });

            expect(getRowTxids()).toEqual(['btc-newest', 'btc-oldest']);
            expect(screen.queryByTestId('@wallet/accounts/filter/account')).not.toBeInTheDocument();
            expect(screen.queryByTestId('@wallet/accounts/filter/network')).not.toBeInTheDocument();
            expect(screen.queryByTestId('@wallet/accounts/filter/asset')).not.toBeInTheDocument();
            expect(screen.getByTestId('@wallet/accounts/filter/type')).toBeInTheDocument();
            expect(
                screen.getByTestId('@wallet/accounts/export-transactions/dropdown'),
            ).toBeInTheDocument();
        });
    });
});
