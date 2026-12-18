import { getTranslation } from '@suite-native/intl';
import { renderWithBasicProvider, screen } from '@suite-native/test-utils';

import { ExchangeFlowScreenHeader } from './ExchangeFlowScreenHeader';

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ setOptions: jest.fn() }),
}));

describe('ExchangeFlowScreenHeader', () => {
    it('renders the trade title', async () => {
        await renderWithBasicProvider(<ExchangeFlowScreenHeader />);

        expect(
            screen.getByText(getTranslation('moduleTrading.tradingExchangeFlowScreen.screenTitle')),
        ).toBeOnTheScreen();
    });
});
