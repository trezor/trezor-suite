import { tradingExchangeActions } from '@suite-common/trading';
import { getTranslation } from '@suite-native/intl';
import { screen } from '@suite-native/test-utils-store';
import { mercuryoFixedWorstQuote } from '@suite-native/trading-fixtures';

import { ExchangeFlowBelowCards } from './ExchangeFlowBelowCards';
import { type ExchangeFlowFooterState } from '../../../hooks/exchange/useExchangeFlowFooter';
import {
    createTradingTestStore,
    renderWithTradingProvider,
} from '../../../test-utils/tradingTestUtils';

jest.mock('../Confirmation/ConfirmationQuoteDebugView', () => ({
    ConfirmationQuoteDebugView: () => {
        const { Text: MockText } = jest.requireActual('react-native');

        return <MockText>debug view</MockText>;
    },
}));

const HOW_TRADING_WORKS = getTranslation(
    'moduleTrading.tradingScreen.footer.howTradingWorksSheet.title',
);

const renderBelowCards = (state: ExchangeFlowFooterState | undefined) => {
    const store = createTradingTestStore({ tradeType: 'exchange' });
    store.dispatch(tradingExchangeActions.saveSelectedQuote(mercuryoFixedWorstQuote));

    return renderWithTradingProvider(<ExchangeFlowBelowCards state={state} />, {
        tradeType: 'exchange',
        services: { store },
    });
};

describe('ExchangeFlowBelowCards', () => {
    it('renders the provider footer below the swap step', async () => {
        await renderBelowCards({
            type: 'preview',
            isContinueDisabled: false,
            onSignTransactionNavigation: jest.fn(),
        });

        expect(screen.getByText(HOW_TRADING_WORKS)).toBeOnTheScreen();
    });

    it('renders the debug view below the confirming step', async () => {
        await renderBelowCards({
            type: 'confirming',
            flowType: 'approve',
            isFailed: false,
            forceStatus: jest.fn(),
            approvalTxid: null,
            transactionStatus: { isConfirmed: false, isFailed: false, isPending: true },
        });

        expect(screen.getByText('debug view')).toBeOnTheScreen();
    });

    it.each([undefined, { type: 'approval', isReady: true, flowType: 'approve' }] satisfies (
        ExchangeFlowFooterState | undefined
    )[])('renders nothing below the cards for %j', async state => {
        await renderBelowCards(state);

        expect(screen.toJSON()).toBeNull();
    });
});
