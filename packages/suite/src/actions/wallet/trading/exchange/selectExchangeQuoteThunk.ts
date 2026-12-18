import { type ExchangeTrade } from 'invity-api';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type GotoThunkDeps, type GotoThunkState, gotoThunk } from '@suite/router';
import {
    type SelectExchangeQuoteThunkDeps as SelectCommonExchangeQuoteThunkDeps,
    type TradingRootState,
    cryptoIdToNetworkSymbolAndContractAddress,
    exchangeThunks,
    getCachedTradingCoinSymbol,
    getCachedTradingExchangeProvider,
    selectTradingExchangeQuotesRequest,
} from '@suite-common/trading';
import { type WithServices, createThunk } from '@trezor/redux-utils';

type SelectExchangeQuoteThunkProps = {
    quote: ExchangeTrade;
    exchangeType?: string;
    rateType?: string;
    fractionButton?: number;
};

export type SelectExchangeQuoteThunkState = GotoThunkState & TradingRootState;

type SelectExchangeQuoteThunkDeps = GotoThunkDeps &
    SelectCommonExchangeQuoteThunkDeps &
    WithServices<DesktopAnalyticsDep>;

export const selectExchangeQuoteThunk = createThunk<
    void,
    SelectExchangeQuoteThunkProps,
    { state: SelectExchangeQuoteThunkState; extra: SelectExchangeQuoteThunkDeps }
>(
    'trading/exchange/selectQuoteWithAnalytics',
    async ({ quote, exchangeType, rateType, fractionButton }, { dispatch, getState, extra }) => {
        const quotesRequest = selectTradingExchangeQuotesRequest(getState());
        const provider = getCachedTradingExchangeProvider(
            extra.services.queryClient,
            quote.exchange,
        );

        if (!quotesRequest || !provider) {
            return;
        }

        const {
            networkSymbol: sendCryptoNetworkSymbol,
            contractAddress: sendCryptoContractAddress,
        } = cryptoIdToNetworkSymbolAndContractAddress(quotesRequest.send);
        const {
            networkSymbol: receiveCryptoNetworkSymbol,
            contractAddress: receiveCryptoContractAddress,
        } = cryptoIdToNetworkSymbolAndContractAddress(quotesRequest.receive);

        extra.services.analytics.report({
            type: events.tradeExchangeEvent.name,
            payload: {
                action: 'continue',
                step: 'exchange-form',
                sendCryptoLabel: getCachedTradingCoinSymbol(
                    extra.services.queryClient,
                    quotesRequest.send,
                ),
                sendCryptoNetworkSymbol,
                sendCryptoContractAddress,
                receiveCryptoLabel: getCachedTradingCoinSymbol(
                    extra.services.queryClient,
                    quotesRequest.receive,
                ),
                receiveCryptoNetworkSymbol,
                receiveCryptoContractAddress,
                exchangeType,
                exchangeName: provider.companyName,
                rateType,
                fractionButton: fractionButton
                    ? `${(100 / fractionButton).toString()}%`
                    : undefined,
            },
        });

        await dispatch(
            exchangeThunks.selectQuoteThunk({
                quote,
                nextStep: () => {
                    dispatch(gotoThunk({ routeName: 'wallet-trading-exchange-confirm' }));
                },
            }),
        );
    },
);
