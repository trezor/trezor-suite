import { tradingExchangeActions } from '@suite-common/trading';
import { Text } from '@suite-native/atoms';
import { getTranslation } from '@suite-native/intl';
import { act, renderWithBasicProvider, screen } from '@suite-native/test-utils';
import { mercuryoFixedWorstQuote } from '@suite-native/trading-fixtures';

import { useExchangeApprovalRequiredAlert } from './useExchangeApprovalRequiredAlert';
import {
    createTradingTestStore,
    renderHookWithTradingProvider,
} from '../../test-utils/tradingTestUtils';

const mockShowAlert = jest.fn();
jest.mock('@suite-native/alerts', () => ({
    useAlert: () => ({
        showAlert: mockShowAlert,
        hideAlert: jest.fn(),
    }),
}));

describe('useExchangeApprovalRequiredAlert', () => {
    beforeEach(() => {
        mockShowAlert.mockClear();
    });

    it('shows the info alert with the send coin symbol', async () => {
        const store = createTradingTestStore({ tradeType: 'exchange' });
        store.dispatch(tradingExchangeActions.saveSelectedQuote(mercuryoFixedWorstQuote));
        const { result } = await renderHookWithTradingProvider(
            () => useExchangeApprovalRequiredAlert(),
            { tradeType: 'exchange', services: { store } },
        );

        await act(() => result.current());

        expect(mockShowAlert).toHaveBeenCalledWith(
            expect.objectContaining({ pictogramVariant: 'info' }),
        );
        const { description, primaryButtonTitle } = mockShowAlert.mock.calls[0][0];
        await renderWithBasicProvider(
            <>
                <Text>{description}</Text>
                <Text>{primaryButtonTitle}</Text>
            </>,
        );
        expect(
            screen.getByText(
                getTranslation(
                    'moduleTrading.tradingExchangeFlowScreen.swapStep.approvalRequiredAlert.description',
                    { symbol: 'USDC' },
                ),
            ),
        ).toBeOnTheScreen();
        expect(screen.getByText(getTranslation('generic.buttons.gotIt'))).toBeOnTheScreen();
    });
});
