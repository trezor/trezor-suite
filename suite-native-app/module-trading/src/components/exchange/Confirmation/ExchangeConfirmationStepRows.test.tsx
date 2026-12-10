import { getTranslation } from '@suite-native/intl';
import { screen } from '@suite-native/test-utils-store';

import { ExchangeConfirmationStepRows } from './ExchangeConfirmationStepRows';
import { renderWithTradingProvider } from '../../../test-utils/tradingTestUtils';

jest.mock('./ExchangeConfirmationFeeRow', () => {
    const { Text: MockText } = jest.requireActual('@suite-native/atoms');

    return { ExchangeConfirmationFeeRow: () => <MockText>Fee row</MockText> };
});

jest.mock('./ExchangeConfirmationTransactionIdRow', () => {
    const { Text: MockText } = jest.requireActual('@suite-native/atoms');

    return {
        ExchangeConfirmationTransactionIdRow: () => <MockText>Transaction ID row</MockText>,
    };
});

const ERROR_TEXT = getTranslation('moduleTrading.tradingConfirmationScreen.error');

describe('ExchangeConfirmationStepRows', () => {
    const renderRows = (isFailed: boolean) =>
        renderWithTradingProvider(
            <ExchangeConfirmationStepRows txid="0xabc123" isFailed={isFailed} />,
            { tradeType: 'exchange' },
        );

    it('renders the fee and transaction ID rows without the error banner', async () => {
        await renderRows(false);

        expect(screen.getByText('Fee row')).toBeOnTheScreen();
        expect(screen.getByText('Transaction ID row')).toBeOnTheScreen();
        expect(screen.queryByText(ERROR_TEXT)).not.toBeOnTheScreen();
    });

    it('renders the error banner when the transaction failed', async () => {
        await renderRows(true);

        expect(screen.getByText(ERROR_TEXT)).toBeOnTheScreen();
    });
});
