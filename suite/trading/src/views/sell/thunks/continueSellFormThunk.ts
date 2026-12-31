import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type GotoThunkDeps, type GotoThunkState, gotoThunk } from '@suite/router';
import {
    type SelectSellQuoteThunkDeps,
    type SellFormComposed,
    type SellFormSelectorState,
    type SellQuote,
    type TradingRootState,
    cryptoIdToNetworkSymbolAndContractAddress,
    getCachedTradingSellProvider,
    getCachedTradingSymbolAndContractAddress,
    getSellTradeFromQuote,
    regional,
    selectSellFormDebouncedQuotesRequest,
    selectSellFormFractionButton,
    sellThunks,
    tradingActions,
    tradingSellActions,
} from '@suite-common/trading';
import { type FormState } from '@suite-common/wallet-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';

export type ContinueSellFormParams = {
    quote: SellQuote;
    composed: SellFormComposed;
    // TEMPORARY: Only for the form values the current confirm screen reads. Remove with #36652.
    formState: FormState;
};

export type ContinueSellFormThunkState = SellFormSelectorState & GotoThunkState & TradingRootState;

export type ContinueSellFormThunkDeps = GotoThunkDeps &
    SelectSellQuoteThunkDeps &
    WithServices<DesktopAnalyticsDep>;

export const continueSellFormThunk = createThunk<
    void,
    ContinueSellFormParams,
    { state: ContinueSellFormThunkState; extra: ContinueSellFormThunkDeps }
>(
    '@suite/trading/sellForm/continue',
    async ({ quote, composed, formState }, { dispatch, getState, extra }) => {
        const { analytics, queryClient } = extra.services;
        const quotesRequest = selectSellFormDebouncedQuotesRequest(getState())?.request;

        if (!quotesRequest || !getCachedTradingSellProvider(queryClient, quote.provider.id)) {
            return;
        }

        const fractionButton = selectSellFormFractionButton(getState());

        dispatch(
            tradingActions.saveComposedTransactionInfo({
                selectedFee: composed.selectedFee,
                composed: composed.transaction,
            }),
        );

        // TEMPORARY: The current confirm screen reads the request, the estimate address and the
        // step from wallet.trading.sell. The request is saved before selectQuoteThunk, which
        // returns without it. Remove with #36652.
        dispatch(tradingSellActions.saveQuoteRequest(quotesRequest));
        dispatch(
            tradingSellActions.saveFormValues({
                ...formState,
                sendCryptoSelect: undefined,
                countrySelect: regional.getCountryOptionWithWorldwideFallback(
                    quotesRequest.country ?? regional.UNKNOWN_COUNTRY,
                ),
                amountInCrypto: quotesRequest.amountInCrypto,
            }),
        );
        dispatch(tradingSellActions.setFormStep('PREVIEW'));

        const { coinSymbol: cryptoLabel, contractAddress: cryptoContractAddress } =
            getCachedTradingSymbolAndContractAddress(queryClient, quotesRequest.cryptoCurrency);
        const { networkSymbol: cryptoNetworkSymbol } = cryptoIdToNetworkSymbolAndContractAddress(
            quotesRequest.cryptoCurrency,
        );

        analytics.report({
            type: events.tradeSellEvent.name,
            payload: {
                action: 'continue',
                step: 'sell-form',
                cryptoLabel,
                cryptoNetworkSymbol,
                cryptoContractAddress,
                exchangeName: quote.provider.id,
                receiveMethod: quote.paymentMethod.id,
                countryOfResidence: quotesRequest.country,
                fractionButton: fractionButton === 'max' ? '100%' : fractionButton,
            },
        });

        await dispatch(
            sellThunks.selectQuoteThunk({
                quote: getSellTradeFromQuote(quote),
                nextStep: () => {
                    dispatch(gotoThunk({ routeName: 'wallet-trading-sell-confirm' }));
                },
            }),
        );
    },
);
