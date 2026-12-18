import { renderWithStoreProvider, screen } from '@suite-native/test-utils-store';
import { getWalletState } from '@suite-native/trading-fixtures';

import { SellFiatCurrencySheet } from './SellFiatCurrencySheet';
import { createTradingTestQueryClient } from '../../../test-utils/tradingTestUtils';

describe('SellFiatCurrencySheet', () => {
    const renderSellFiatCurrencySheet = () =>
        renderWithStoreProvider(
            <SellFiatCurrencySheet onFiatSelect={jest.fn()} onClose={jest.fn()} isVisible={true} />,
            {
                preloadedState: { wallet: getWalletState({ tradeType: 'sell' }) },
                services: { queryClient: createTradingTestQueryClient() },
            },
        );

    afterEach(async () => {
        await screen.unmount();
    });

    it('should render items of the sell catalog', async () => {
        const { getByText } = await renderSellFiatCurrencySheet();

        expect(getByText('USD')).toBeOnTheScreen();
        expect(getByText('EUR')).toBeOnTheScreen();
        expect(getByText('PLN')).toBeOnTheScreen();
    });
});
