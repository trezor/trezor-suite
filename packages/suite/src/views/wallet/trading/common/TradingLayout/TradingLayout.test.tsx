import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { mockNetworkIcon } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type WithServices } from '@trezor/redux-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TradingLayout } from './TradingLayout';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const networkIcon = mockNetworkIcon();

jest.mock('@suite-common/tx-simulation', () => ({}));

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectHasRunningDiscovery: () => true,
}));

type TranslationProps = { id: string };

jest.mock('@suite/intl', () => ({
    ...jest.requireActual('@suite/intl'),
    Translation: ({ id }: TranslationProps) => <span data-testid={id}>{id}</span>,
}));

type TradingLayoutNavigationProps = { route?: string };

jest.mock('./TradingLayoutNavigation', () => ({
    TradingLayoutNavigation: ({ route }: TradingLayoutNavigationProps) => (
        <div data-testid="trading-layout-navigation">{route}</div>
    ),
}));

const buildState = (): MockSuiteState => ({
    ...mockInitialAppState,
    router: {
        ...mockInitialAppState.router,
        app: 'wallet',
        route: {
            name: 'wallet-trading-buy',
            pattern: '/accounts/coinmarket/buy',
            app: 'wallet',
        },
    } as MockSuiteState['router'],
});

describe('TradingLayout', () => {
    it('renders the discovery warning above navigation and children', () => {
        const { services } = createTestCompositionRoot<
            WithServices<DesktopAnalyticsDep>,
            MockSuiteState
        >({
            preloadedState: buildState(),
            services: () => ({ analytics: mockDesktopAnalytics() }),
        });

        renderWithProviders(
            { ...services, networks: { networkIcon } },
            <TradingLayout deviceKey={undefined}>
                <div data-testid="trading-content" />
            </TradingLayout>,
        );

        const discoveryWarning = screen.getByTestId('@warning/trezorDiscovery');
        const navigation = screen.getByTestId('trading-layout-navigation');
        const content = screen.getByTestId('trading-content');

        expect(discoveryWarning.compareDocumentPosition(navigation)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
        expect(navigation).toHaveTextContent('wallet-trading-buy');
        expect(navigation.compareDocumentPosition(content)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
});
