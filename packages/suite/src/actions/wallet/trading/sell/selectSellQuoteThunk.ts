import { type SellFiatTrade } from 'invity-api';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type GotoThunkDeps, type GotoThunkState, gotoThunk } from '@suite/router';
import {
    type SelectSellQuoteThunkDeps as SelectCommonSellQuoteThunkDeps,
    type TradingRootState,
    cryptoIdToNetworkSymbolAndContractAddress,
    getCachedTradingSellProvider,
    getCachedTradingSymbolAndContractAddress,
    selectTradingSellQuotesRequest,
    sellThunks,
    sellUtils,
    tradingSellActions,
} from '@suite-common/trading';
import { type WithServices, createThunk } from '@trezor/redux-utils';

type SelectSellQuoteThunkParams = { quote: SellFiatTrade; fractionButton?: number };

export type SelectSellQuoteThunkState = GotoThunkState & TradingRootState;

type SelectSellQuoteThunkDeps = GotoThunkDeps &
    SelectCommonSellQuoteThunkDeps &
    WithServices<DesktopAnalyticsDep>;

export const selectSellQuoteThunk = createThunk<
    void,
    SelectSellQuoteThunkParams,
    { state: SelectSellQuoteThunkState; extra: SelectSellQuoteThunkDeps }
>(
    'trading/sell/selectQuoteWithAnalytics',
    async ({ quote, fractionButton }, { dispatch, getState, extra }) => {
        const quotesRequest = selectTradingSellQuotesRequest(getState());
        const provider = getCachedTradingSellProvider(extra.services.queryClient, quote.exchange);

        if (!quotesRequest || !provider) {
            return;
        }

        dispatch(tradingSellActions.setFormStep(sellUtils.getStepForQuote({ provider, quote })));

        const { coinSymbol: cryptoLabel, contractAddress: cryptoContractAddress } =
            getCachedTradingSymbolAndContractAddress(
                extra.services.queryClient,
                quotesRequest.cryptoCurrency,
            );
        const { networkSymbol: cryptoNetworkSymbol } = cryptoIdToNetworkSymbolAndContractAddress(
            quotesRequest.cryptoCurrency,
        );

        extra.services.analytics.report({
            type: events.tradeSellEvent.name,
            payload: {
                action: 'continue',
                step: 'sell-form',
                cryptoLabel,
                cryptoNetworkSymbol,
                cryptoContractAddress,
                exchangeName: quote.exchange,
                receiveMethod: quote.paymentMethod,
                countryOfResidence: quotesRequest.country,
                fractionButton: fractionButton
                    ? `${(100 / fractionButton).toString()}%`
                    : undefined,
            },
        });

        const nextStep = () => {
            dispatch(gotoThunk({ routeName: 'wallet-trading-sell-confirm' }));
        };

        await dispatch(sellThunks.selectQuoteThunk({ quote, nextStep }));
    },
);
