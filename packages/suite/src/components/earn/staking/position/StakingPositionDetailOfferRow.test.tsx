import '@suite-common/test-utils/globalOverrides';

import { type PropsWithChildren } from 'react';

import { screen } from '@testing-library/react';

import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailOfferRow } from './StakingPositionDetailOfferRow';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

const HIDDEN = '@test/hidden';

// The placeholder itself hides through styles; the test only asks which figures it wraps.
jest.mock('@suite/discreet-mode', () => ({
    HiddenPlaceholder: ({ children }: PropsWithChildren) => (
        <span data-testid="@test/hidden">{children}</span>
    ),
}));

const renderRow = (visibility?: 'confidential' | 'public') => {
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: mockInitialAppState,
        reducer: (state = mockInitialAppState) => state,
        services: () => ({}),
    });

    return renderWithProviders(
        { ...services, networks: mockNetworksServices() },
        <StakingPositionDetailOfferRow
            title="Earn by staking"
            description="Network fee applies"
            value="0.1 ETH"
            valueDescription="Minimum stake"
            visibility={visibility}
        />,
    );
};

describe('StakingPositionDetailOfferRow', () => {
    it('hides its figures in discreet mode, as a gain of the account', () => {
        renderRow();

        expect(screen.getAllByTestId(HIDDEN).map(figure => figure.textContent)).toEqual([
            'Network fee applies',
            '0.1 ETH',
            'Minimum stake',
        ]);
    });

    it('keeps public figures readable, as the minimum stake of the product', () => {
        renderRow('public');

        expect(screen.queryByTestId(HIDDEN)).not.toBeInTheDocument();
        expect(screen.getByText('0.1 ETH')).toBeInTheDocument();
        expect(screen.getByText('Minimum stake')).toBeInTheDocument();
    });
});
