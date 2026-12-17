import '@suite-common/test-utils/globalOverrides';

import { fireEvent, screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import { mockNetworkIcon } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';
import { type TransactionFilter } from '#src/utils/wallet/transactionFilters';

import { TransactionSearchBar } from './TransactionSearchBar';
import { type TransactionFilterOptions } from './transactionFilterOptions';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');

const BITCOIN_NETWORK: TransactionFilter = { kind: 'network', networkSymbol: BTC };
const SENT_TYPE: TransactionFilter = { kind: 'type', displayKind: 'sent' };
const PENDING_STATUS: TransactionFilter = { kind: 'status', status: 'pending' };

const OPTIONS: TransactionFilterOptions = {
    // One account and one asset are no choice, so neither kind is offered.
    account: [{ filter: { kind: 'account', accountKey: mockAccountKey() }, label: 'Bitcoin #1' }],
    network: [
        { filter: BITCOIN_NETWORK, label: 'Bitcoin' },
        { filter: { kind: 'network', networkSymbol: ETH }, label: 'Ethereum' },
    ],
    asset: [],
    type: [
        { filter: { kind: 'type', displayKind: 'received' }, label: 'Received' },
        { filter: SENT_TYPE, label: 'Sent' },
    ],
    status: [{ filter: PENDING_STATUS, label: 'Pending' }],
    date: [{ filter: { kind: 'date', preset: 'today' }, label: 'Today' }],
    labelled: [{ filter: { kind: 'labelled', isLabelled: true }, label: 'With a label' }],
};

const SEARCH_INPUT = '@wallet/accounts/search-icon';

type RenderSearchBarParams = {
    filters?: TransactionFilter[];
    searchQuery?: string;
};

const renderSearchBar = ({ filters = [], searchQuery = '' }: RenderSearchBarParams = {}) => {
    const onFiltersChange = jest.fn();
    const onSearchQueryChange = jest.fn();
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: mockInitialAppState,
    });

    renderWithProviders(
        { ...services, networks: { networkIcon: mockNetworkIcon() } },
        <TransactionSearchBar
            options={OPTIONS}
            filters={filters}
            searchQuery={searchQuery}
            onFiltersChange={onFiltersChange}
            onSearchQueryChange={onSearchQueryChange}
        />,
    );

    return { onFiltersChange, onSearchQueryChange };
};

describe(TransactionSearchBar.name, () => {
    it('offers the filter kinds that have a choice once it is focused', () => {
        renderSearchBar();

        expect(screen.queryByTestId('@wallet/accounts/search/panel')).not.toBeInTheDocument();

        fireEvent.focus(screen.getByTestId(SEARCH_INPUT));

        expect(screen.getByTestId('@wallet/accounts/search/kind/network')).toHaveTextContent(
            messages.TR_TX_FILTER_NETWORK.defaultMessage,
        );
        expect(screen.getByTestId('@wallet/accounts/search/kind/type')).toBeInTheDocument();
        expect(screen.getByTestId('@wallet/accounts/search/kind/date')).toBeInTheDocument();
        expect(
            screen.queryByTestId('@wallet/accounts/search/kind/account'),
        ).not.toBeInTheDocument();
        expect(screen.queryByTestId('@wallet/accounts/search/kind/asset')).not.toBeInTheDocument();
    });

    it('passes the typed text on as the search', () => {
        const { onSearchQueryChange } = renderSearchBar();

        fireEvent.change(screen.getByTestId(SEARCH_INPUT), { target: { value: '> 0.01' } });

        expect(onSearchQueryChange).toHaveBeenCalledWith('> 0.01');
    });

    it('suggests the filter a typed word names and turns it into a filter', () => {
        const { onFiltersChange, onSearchQueryChange } = renderSearchBar({ searchQuery: 'bitc' });

        fireEvent.focus(screen.getByTestId(SEARCH_INPUT));
        fireEvent.click(screen.getByTestId('@wallet/accounts/search/suggestion/network:btc'));

        expect(onFiltersChange).toHaveBeenCalledWith([BITCOIN_NETWORK]);
        expect(onSearchQueryChange).toHaveBeenCalledWith('');
        expect(screen.queryByTestId('@wallet/accounts/search/panel')).not.toBeInTheDocument();
    });

    it('keeps a text no filter is named by as the search', () => {
        const { onFiltersChange } = renderSearchBar({ searchQuery: 'bc1q' });

        fireEvent.focus(screen.getByTestId(SEARCH_INPUT));

        expect(
            screen.queryByText(messages.TR_TX_SEARCH_SUGGESTED_FILTERS.defaultMessage),
        ).toBeNull();

        fireEvent.keyDown(screen.getByTestId(SEARCH_INPUT), { key: 'Enter' });

        expect(onFiltersChange).not.toHaveBeenCalled();
        expect(screen.queryByTestId('@wallet/accounts/search/panel')).not.toBeInTheDocument();
    });

    it('walks to a filter value with the keyboard', () => {
        const { onFiltersChange } = renderSearchBar();
        const input = screen.getByTestId(SEARCH_INPUT);

        // Network, then Type: the second of the offered kinds.
        fireEvent.focus(input);
        fireEvent.keyDown(input, { key: 'ArrowDown' });
        fireEvent.keyDown(input, { key: 'Enter' });
        // Received, then Sent.
        fireEvent.keyDown(input, { key: 'ArrowDown' });
        fireEvent.keyDown(input, { key: 'Enter' });

        expect(onFiltersChange).toHaveBeenCalledWith([SENT_TYPE]);
        // A kind that takes several values stays open for the next one.
        expect(screen.getByTestId('@wallet/accounts/search/option/type:received')).toBeVisible();

        fireEvent.keyDown(input, { key: 'Escape' });

        expect(screen.getByTestId('@wallet/accounts/search/kind/type')).toBeInTheDocument();
    });

    it('closes after a value of a kind that holds one value', () => {
        const { onFiltersChange } = renderSearchBar();

        fireEvent.focus(screen.getByTestId(SEARCH_INPUT));
        fireEvent.click(screen.getByTestId('@wallet/accounts/search/kind/status'));
        fireEvent.click(screen.getByTestId('@wallet/accounts/search/option/status:pending'));

        expect(onFiltersChange).toHaveBeenCalledWith([PENDING_STATUS]);
        expect(screen.queryByTestId('@wallet/accounts/search/panel')).not.toBeInTheDocument();
    });

    it('shows the filters as chips that can be removed', () => {
        const { onFiltersChange } = renderSearchBar({ filters: [BITCOIN_NETWORK, SENT_TYPE] });

        expect(screen.getByTestId('@wallet/accounts/search/chip/network')).toHaveTextContent(
            'Bitcoin',
        );
        expect(screen.getByTestId('@wallet/accounts/search/chip/type')).toHaveTextContent('Sent');

        fireEvent.click(screen.getByTestId('@wallet/accounts/search/chip/network/remove'));

        expect(onFiltersChange).toHaveBeenCalledWith([SENT_TYPE]);
    });

    it('removes the last chip with Backspace in the empty field', () => {
        const { onFiltersChange } = renderSearchBar({ filters: [BITCOIN_NETWORK, SENT_TYPE] });

        fireEvent.keyDown(screen.getByTestId(SEARCH_INPUT), { key: 'Backspace' });

        expect(onFiltersChange).toHaveBeenCalledWith([BITCOIN_NETWORK]);
    });

    it('clears the filters and the text at once', () => {
        const { onFiltersChange, onSearchQueryChange } = renderSearchBar({
            filters: [BITCOIN_NETWORK],
            searchQuery: 'abc',
        });

        fireEvent.click(screen.getByTestId('@wallet/accounts/search/clear'));

        expect(onFiltersChange).toHaveBeenCalledWith([]);
        expect(onSearchQueryChange).toHaveBeenCalledWith('');
    });
});
