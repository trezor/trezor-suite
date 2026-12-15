import { useSelector } from 'react-redux';

import type { ExchangeTrade } from 'invity-api';

import {
    getExchangeQuoteShortfall,
    selectTradingExchangeIsLoading,
    selectTradingExchangeQuotesRequest,
    useGroupedExchangeQuotes,
} from '@suite-common/trading';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { useServices } from '@trezor/dependency-injection';

import { ExchangeProviderPicker } from './ExchangeProviderPicker';
import { useExchangeFormContext } from '../../hooks/exchange/useExchangeFormContext';
import { useSheetControls } from '../../hooks/general/useSheetControls';
import { ProviderSheet } from '../general/ProviderSheet/ProviderSheet';

export const ExchangeRateAndProviderPicker = () => {
    const isLoading = useSelector(selectTradingExchangeIsLoading);
    const quotesRequest = useSelector(selectTradingExchangeQuotesRequest);
    const quotes = useGroupedExchangeQuotes();
    const { analytics } = useServices(injectNativeAnalytics);
    const form = useExchangeFormContext();

    const { isSheetVisible, hideSheet, showSheet, setSelectedValue, selectedValue } =
        useSheetControls(form, 'quote');

    if (!selectedValue && !isLoading) {
        return null;
    }

    const handleItemPress = () => {
        if (isLoading) {
            return;
        }

        showSheet();
        analytics.report({
            type: events.tradingCompareOffersEvent.name,
            payload: {
                type: 'exchange',
            },
        });
    };

    const handleQuoteSelect = (quote: ExchangeTrade) => {
        setSelectedValue(quote);

        if (selectedValue?.exchange === quote.exchange && selectedValue?.isDex === quote.isDex) {
            return;
        }

        analytics.report({
            type: events.tradingParameterChangedEvent.name,
            payload: {
                type: 'exchange',
                parameter: 'provider',
            },
        });
    };

    return (
        <>
            <ExchangeProviderPicker
                isLoading={isLoading}
                selectedValue={selectedValue}
                handleProviderPress={handleItemPress}
            />
            <ProviderSheet
                quotes={quotes}
                isVisible={isSheetVisible}
                onClose={hideSheet}
                onQuoteSelect={handleQuoteSelect}
                getQuoteShortfall={quote => getExchangeQuoteShortfall(quote, quotesRequest)}
                selectedQuote={selectedValue}
                tradingType="exchange"
            />
        </>
    );
};
