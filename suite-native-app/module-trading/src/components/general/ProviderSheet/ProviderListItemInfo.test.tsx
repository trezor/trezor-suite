import {
    type RequestedAmountShortfall,
    type TradingProviderInfo,
    type TradingTradeType,
} from '@suite-common/trading';
import {
    getInitializedTradingStateWithQuotes,
    mercuryoApplePayBuyQuote,
} from '@suite-native/trading-fixtures';

import { ProviderListItemInfo } from './ProviderListItemInfo';
import {
    type PreloadedStatePartial,
    type TradingTestPreloadedState,
    renderWithTradingProvider,
} from '../../../test-utils/tradingTestUtils';

const provider = { companyName: 'Mercuryo', logo: '' } as TradingProviderInfo;

const overridesWithQuotes: PreloadedStatePartial<TradingTestPreloadedState> = {
    wallet: { trading: getInitializedTradingStateWithQuotes() },
};

describe('ProviderListItemInfo', () => {
    const renderProviderListItemInfo = (
        quote: TradingTradeType,
        shortfall: RequestedAmountShortfall | null,
    ) =>
        renderWithTradingProvider(
            <ProviderListItemInfo quote={quote} provider={provider} shortfall={shortfall} />,
            { overrides: overridesWithQuotes },
        );

    it('should render shortfall note for a shortfall quote', async () => {
        const { getByText } = await renderProviderListItemInfo(mercuryoApplePayBuyQuote, {
            shortfallRatio: 0.2,
            fiatShortfall: { amount: 2, currency: 'eur' },
        });

        expect(getByText('20% less to receive than requested (€2.00)')).toBeOnTheScreen();
    });

    it('should not render shortfall note when quote does not have shortfall', async () => {
        const { queryByText } = await renderProviderListItemInfo(mercuryoApplePayBuyQuote, null);

        expect(queryByText(/less to receive/)).toBeNull();
    });
});
