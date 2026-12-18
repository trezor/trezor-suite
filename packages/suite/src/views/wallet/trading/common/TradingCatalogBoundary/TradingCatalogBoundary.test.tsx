import '@suite-common/test-utils/globalOverrides';

import { fireEvent, screen } from '@testing-library/react';

import { type GuardedQuery } from '@suite-common/react-query';
import { createTestCompositionRoot } from '@suite-common/test-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TradingCatalogBoundary } from './TradingCatalogBoundary';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const renderBoundary = (catalogQueries: GuardedQuery[]) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: mockInitialAppState,
    });

    renderWithProviders(
        services,
        <TradingCatalogBoundary catalogQueries={catalogQueries}>
            <div data-testid="form" />
        </TradingCatalogBoundary>,
    );
};

describe('TradingCatalogBoundary', () => {
    it('shows the form once both catalogs have data', () => {
        renderBoundary([
            { data: {}, isError: false, isFetching: false, refetch: jest.fn() },
            { data: {}, isError: false, isFetching: false, refetch: jest.fn() },
        ]);

        expect(screen.getByTestId('form')).toBeInTheDocument();
    });

    it('refetches the failed catalog when the user tries again', () => {
        const refetch = jest.fn();
        renderBoundary([
            { data: {}, isError: false, isFetching: false, refetch: jest.fn() },
            { data: undefined, isError: true, isFetching: false, refetch },
        ]);

        expect(screen.queryByTestId('form')).not.toBeInTheDocument();

        fireEvent.click(screen.getByTestId('@trading/catalog-error/retry'));

        expect(refetch).toHaveBeenCalledTimes(1);
    });
});
