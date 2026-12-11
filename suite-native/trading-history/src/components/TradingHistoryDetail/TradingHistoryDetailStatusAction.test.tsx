import { Linking } from 'react-native';

import { getTranslation } from '@suite-native/intl';
import { AppTabsRoutes, RootStackRoutes } from '@suite-native/navigation';
import { userEvent, waitFor } from '@suite-native/test-utils-store';
import {
    exchangeMercuryo,
    getBuyTrade,
    getExchangeTrade,
    getSellTrade,
} from '@suite-native/trading-fixtures';

import { TradingHistoryDetailStatusAction } from './TradingHistoryDetailStatusAction';
import { renderWithTradingHistoryProvider } from '../../test-utils/tradingHistoryTestUtils';

const mockPopTo = jest.fn();
const startNewTradeTestID = '@trading-history/detail/action/start-new-trade';

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ popTo: mockPopTo }),
}));

describe('TradingHistoryDetailStatusAction', () => {
    const mockCanOpenURL = jest.spyOn(Linking, 'canOpenURL');
    const mockOpenURL = jest.spyOn(Linking, 'openURL');

    beforeEach(() => {
        jest.clearAllMocks();
        mockCanOpenURL.mockResolvedValue(true);
    });

    it('renders a start-new-trade action for a failed trade', async () => {
        const trade = getBuyTrade({ status: 'ERROR' });
        const { getByTestId, getByText } = await renderWithTradingHistoryProvider(
            <TradingHistoryDetailStatusAction
                providerName={trade.data.exchange}
                tradeType={trade.tradeType}
                status={trade.data.status}
            />,
        );

        expect(getByTestId(startNewTradeTestID)).toBeOnTheScreen();
        expect(
            getByText(
                getTranslation('moduleTrading.tradeHistory.detail.actionButton.startNew.buy'),
            ),
        ).toBeOnTheScreen();
    });

    it('does not render a button for an in-progress trade', async () => {
        const trade = getBuyTrade({ status: 'SUBMITTED' });
        const { queryByTestId } = await renderWithTradingHistoryProvider(
            <TradingHistoryDetailStatusAction
                providerName={trade.data.exchange}
                tradeType={trade.tradeType}
                status={trade.data.status}
            />,
        );

        expect(queryByTestId(startNewTradeTestID)).toBeNull();
        expect(queryByTestId('@trading-history/detail/action/contact-provider')).toBeNull();
    });

    it.each([
        ['buy', getBuyTrade({ status: 'SUCCESS' })],
        ['sell', getSellTrade({ status: 'SUCCESS' })],
        ['exchange', getExchangeTrade({ status: 'SUCCESS' })],
    ] as const)(
        'opens the matching trading form for a new %s trade',
        async (tradingType, trade) => {
            const { getByTestId, getByText } = await renderWithTradingHistoryProvider(
                <TradingHistoryDetailStatusAction
                    providerName={trade.data.exchange}
                    tradeType={trade.tradeType}
                    status={trade.data.status}
                />,
            );

            expect(
                getByText(
                    getTranslation(
                        `moduleTrading.tradeHistory.detail.actionButton.startNew.${tradingType}`,
                    ),
                ),
            ).toBeOnTheScreen();

            await userEvent.press(getByTestId(startNewTradeTestID));

            expect(mockPopTo).toHaveBeenCalledWith(RootStackRoutes.AppTabs, {
                screen: AppTabsRoutes.Trading,
                params: { tradingType },
            });
        },
    );

    it('opens provider support for the KYC action', async () => {
        const trade = getExchangeTrade({ status: 'KYC' });
        const { getByTestId, getByText } = await renderWithTradingHistoryProvider(
            <TradingHistoryDetailStatusAction
                providerName={trade.data.exchange}
                tradeType={trade.tradeType}
                status={trade.data.status}
            />,
        );

        const contactProviderButton = getByTestId(
            '@trading-history/detail/action/contact-provider',
        );

        expect(contactProviderButton).toBeOnTheScreen();
        expect(
            getByText(
                getTranslation('moduleTrading.tradeHistory.detail.actionButton.contactProvider', {
                    providerName: exchangeMercuryo.companyName,
                }),
            ),
        ).toBeOnTheScreen();

        await userEvent.press(contactProviderButton);

        await waitFor(() => {
            expect(mockOpenURL).toHaveBeenCalledWith(exchangeMercuryo.supportUrl);
        });
        expect(mockPopTo).not.toHaveBeenCalled();
    });

    it('does not render the KYC action when provider support is unavailable', async () => {
        const trade = getExchangeTrade({ status: 'KYC' });
        const { queryByTestId } = await renderWithTradingHistoryProvider(
            <TradingHistoryDetailStatusAction
                providerName="provider-without-metadata"
                tradeType={trade.tradeType}
                status={trade.data.status}
            />,
        );

        expect(
            queryByTestId('@trading-history/detail/action/contact-provider'),
        ).not.toBeOnTheScreen();
    });
});
