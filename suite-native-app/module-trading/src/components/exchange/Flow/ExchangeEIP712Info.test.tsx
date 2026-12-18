import { getTranslation } from '@suite-native/intl';
import { renderWithBasicProvider, screen } from '@suite-native/test-utils';

import { ExchangeEIP712Info } from './ExchangeEIP712Info';

describe('ExchangeEIP712Info', () => {
    it('renders all three bullet points', async () => {
        await renderWithBasicProvider(<ExchangeEIP712Info />);

        expect(
            screen.getByText(
                getTranslation('moduleTrading.tradingExchangePreviewScreen.eip712Info.bullet1'),
            ),
        ).toBeOnTheScreen();
        expect(
            screen.getByText(
                getTranslation('moduleTrading.tradingExchangePreviewScreen.eip712Info.bullet2'),
            ),
        ).toBeOnTheScreen();
        expect(
            screen.getByText(
                getTranslation('moduleTrading.tradingExchangePreviewScreen.eip712Info.bullet3'),
            ),
        ).toBeOnTheScreen();
    });
});
