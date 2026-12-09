import { type Store } from '@reduxjs/toolkit';

import { mockNetworksServices } from '@suite-common/networks/mocks';
import { type ExchangeIssue, tradingExchangeActions } from '@suite-common/trading';
import { screen } from '@suite-native/test-utils-store';
import { type TradingRootState } from '@suite-native/trading-state';

import { ExchangeFlowSwapStepBanners } from './ExchangeFlowSwapStepBanners';
import { useExchangeIssue } from '../../../hooks/exchange/useExchangeIssue';
import {
    createTradingTestStore,
    renderWithTradingProvider,
} from '../../../test-utils/tradingTestUtils';

jest.mock('../../../hooks/exchange/useExchangeIssue', () => ({
    useExchangeIssue: jest.fn(),
}));

jest.mock('../ExchangePreview/ExchangePreviewIssueBanner', () => {
    const { Text } = jest.requireActual('@suite-native/atoms');

    return { ExchangePreviewIssueBanner: () => <Text>Issue banner</Text> };
});

const BANNERS_TEST_ID = '@exchange-flow/swap/banners';
const ISSUE = { type: 'slippage-too-low', severity: 'warning' } as ExchangeIssue;

const mockUseExchangeIssue = jest.mocked(useExchangeIssue);

describe('ExchangeFlowSwapStepBanners', () => {
    let store: Store<TradingRootState>;

    const renderBanners = ({
        txnErrorString = null,
        isErrorBannerVisible = false,
    }: {
        txnErrorString?: string | null;
        isErrorBannerVisible?: boolean;
    } = {}) =>
        renderWithTradingProvider(
            <ExchangeFlowSwapStepBanners
                txnErrorString={txnErrorString}
                isErrorBannerVisible={isErrorBannerVisible}
                onSignTransactionNavigation={jest.fn()}
            />,
            { services: { store, networks: mockNetworksServices() }, tradeType: 'exchange' },
        );

    const mockIssue = (issue: ExchangeIssue | null) =>
        mockUseExchangeIssue.mockReturnValue({
            isSimulationEnabled: false,
            isSimulationLoading: false,
            isSimulation: false,
            issue,
        });

    beforeEach(() => {
        jest.clearAllMocks();
        mockIssue(null);
        store = createTradingTestStore({ tradeType: 'exchange' });
    });

    it('renders nothing without a banner', async () => {
        await renderBanners();

        expect(screen.queryByTestId(BANNERS_TEST_ID)).not.toBeOnTheScreen();
    });

    it('renders the last error message', async () => {
        store.dispatch(tradingExchangeActions.setLastErrorMessage('Quote expired'));

        await renderBanners();

        expect(screen.getByTestId(BANNERS_TEST_ID)).toHaveTextContent('Quote expired', {
            exact: false,
        });
    });

    it('renders the transaction error banner', async () => {
        await renderBanners({ txnErrorString: 'Signing failed', isErrorBannerVisible: true });

        expect(screen.getByText('Signing failed')).toBeOnTheScreen();
    });

    it('renders the issue banner', async () => {
        mockIssue(ISSUE);

        await renderBanners();

        expect(screen.getByText('Issue banner')).toBeOnTheScreen();
    });

    it('renders nothing for an issue hidden by a transaction error left to the fee row', async () => {
        mockIssue(ISSUE);

        await renderBanners({ txnErrorString: 'Insufficient funds' });

        expect(screen.queryByTestId(BANNERS_TEST_ID)).not.toBeOnTheScreen();
    });
});
