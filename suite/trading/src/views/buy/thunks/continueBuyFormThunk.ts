import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type GotoThunkDeps, type GotoThunkState, gotoThunk } from '@suite/router';
import {
    type BuyQuote,
    type SelectBuyQuoteThunkDeps,
    type TradingFormAccountRootState,
    buyFormActions,
    buyThunks,
    cryptoIdToNetworkSymbolAndContractAddress,
    getBuyTradeFromQuote,
    getCachedTradingCoinInfo,
    selectBuyFormDebouncedQuotesRequest,
    selectBuyFormInstanceId,
    selectBuyFormIsOpen,
    selectBuyFormReceiveExtraField,
    selectTradingActiveSection,
    selectTradingBuyAccountKey,
    selectTradingFormAccount,
    tradingBuyActions,
    tradingThunks,
} from '@suite-common/trading';
import { type WithServices, createSingleInstanceThunk } from '@trezor/redux-utils';

import { submitRequestForm } from '../../../utils/submitRequestForm';
import {
    type BuyFormReceiveSelectorState,
    selectBuyFormReceiveAccount,
    selectBuyFormReceiveAddress,
} from '../state/buyFormReceiveSelectors';
import { createBuyQuoteLink } from '../utils/createBuyQuoteLink';

export type ContinueBuyFormThunkState = BuyFormReceiveSelectorState &
    GotoThunkState &
    TradingFormAccountRootState;

export type ContinueBuyFormThunkDeps = GotoThunkDeps &
    SelectBuyQuoteThunkDeps &
    WithServices<DesktopAnalyticsDep & DesktopApiDep<'getHttpReceiverAddress'>>;

export type ContinueBuyFormThunkProps = {
    /** The quote the form shows as ready to continue with. */
    quote: BuyQuote;
};

export const continueBuyFormThunk = createSingleInstanceThunk<
    ContinueBuyFormThunkProps,
    void,
    { state: ContinueBuyFormThunkState; extra: ContinueBuyFormThunkDeps }
>('@suite/trading/buyForm/continue', async ({ quote }, { dispatch, getState, extra }) => {
    const { queryClient } = extra.services;
    const quotesRequest = selectBuyFormDebouncedQuotesRequest(getState())?.request;
    const account = selectTradingFormAccount(getState(), 'buy');
    const receiveAccount = selectBuyFormReceiveAccount(getState());
    const address = selectBuyFormReceiveAddress(getState(), quote.canUseExternalAddress);

    if (!quotesRequest || !account || !address) {
        return;
    }

    const receive = receiveAccount
        ? { type: 'account' as const, accountKey: receiveAccount.key, address }
        : {
              type: 'external' as const,
              address,
              extraField: selectBuyFormReceiveExtraField(getState()),
          };

    if (!selectTradingBuyAccountKey(getState())) {
        dispatch(tradingBuyActions.setTradingAccountKey(account.key));
    }

    const formInstanceId = selectBuyFormInstanceId(getState());
    const returnUrl = await createBuyQuoteLink(
        extra.services,
        { ...quotesRequest, paymentMethod: quote.paymentMethod.id },
        receiveAccount ?? account,
    );

    if (
        !selectBuyFormIsOpen(getState()) ||
        selectBuyFormInstanceId(getState()) !== formInstanceId ||
        selectTradingActiveSection(getState()) !== 'buy'
    ) {
        return;
    }

    const { networkSymbol: cryptoNetworkSymbol, contractAddress: cryptoContractAddress } =
        cryptoIdToNetworkSymbolAndContractAddress(quotesRequest.receiveCurrency);
    const cryptoLabel = getCachedTradingCoinInfo(queryClient, quotesRequest.receiveCurrency)?.name;

    extra.services.analytics.report({
        type: events.tradeBuyEvent.name,
        payload: {
            action: 'continue',
            step: 'buy-form',
            cryptoLabel,
            cryptoNetworkSymbol,
            cryptoContractAddress,
            exchangeName: quote.provider.id,
            paymentMethod: quote.paymentMethod.id,
            countryOfResidence: quotesRequest.country,
        },
    });

    // Provider login submits a trade before a quote can be selected.
    if (quote.requiresProviderLogin) {
        dispatch(tradingThunks.setTradeApiKeyThunk({ account: receiveAccount ?? undefined }));
    }

    await dispatch(
        buyThunks.selectQuoteThunk({
            quote: getBuyTradeFromQuote(quote),
            quotesRequest,
            saveSelectedQuote: () =>
                buyFormActions.quoteSelected({ quote, receive, request: quotesRequest }),
            returnUrl,
            loginRequest: form => {
                if (!form) {
                    return;
                }

                submitRequestForm(
                    extra.services,
                    form.formMethod,
                    form.formAction,
                    form.formTarget || '_self',
                    form.fields,
                );
            },
            nextStep: () => {
                dispatch(gotoThunk({ routeName: 'wallet-trading-buy-confirm' }));
            },
        }),
    );
});
