import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type GotoThunkDeps, type GotoThunkState, gotoThunk } from '@suite/router';
import {
    type SelectBuyQuoteThunkDeps,
    type TradingFormAccountRootState,
    areBuyQuotesReady,
    buyFormActions,
    buyThunks,
    cryptoIdToNetworkSymbolAndContractAddress,
    getBuyQuotesQueryState,
    getBuyTradeFromQuote,
    getCachedBuyFormBuyInfo,
    getCachedTradingInfoCatalog,
    selectBuyFormInstanceId,
    selectBuyFormIsOpen,
    selectBuyFormReceiveExtraField,
    selectSelectedBuyQuote,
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
    selectBuyFormIsSubmittable,
    selectBuyFormReceiveAccount,
    selectBuyFormReceiveAddress,
    selectBuyQuotesParams,
} from '../state/buyFormReceiveSelectors';
import { createBuyQuoteLink } from '../utils/createBuyQuoteLink';

export type ContinueBuyFormThunkState = BuyFormReceiveSelectorState &
    GotoThunkState &
    TradingFormAccountRootState;

export type ContinueBuyFormThunkDeps = GotoThunkDeps &
    SelectBuyQuoteThunkDeps &
    WithServices<DesktopAnalyticsDep & DesktopApiDep<'getHttpReceiverAddress'>>;

export const continueBuyFormThunk = createSingleInstanceThunk<
    void,
    void,
    { state: ContinueBuyFormThunkState; extra: ContinueBuyFormThunkDeps }
>('@suite/trading/buyForm/continue', async (_, { dispatch, getState, extra }) => {
    const { queryClient } = extra.services;

    const quote = selectSelectedBuyQuote(getState());
    const buyInfo = getCachedBuyFormBuyInfo(queryClient);
    const params = selectBuyQuotesParams(
        getState(),
        buyInfo,
        getCachedTradingInfoCatalog(queryClient),
    );
    if (!quote || !params || !selectBuyFormIsSubmittable(getState(), buyInfo)) {
        return;
    }

    const { request: quotesRequest } = params;
    const query = getBuyQuotesQueryState(queryClient, params);

    if (!areBuyQuotesReady(query) || !query?.data?.quotes.includes(quote)) {
        return;
    }

    const account = selectTradingFormAccount(getState(), 'buy');
    const receiveAccount = selectBuyFormReceiveAccount(getState());
    const address = selectBuyFormReceiveAddress(getState());

    if (!account || !address) {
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

    extra.services.analytics.report({
        type: events.tradeBuyEvent.name,
        payload: {
            action: 'continue',
            step: 'buy-form',
            cryptoLabel: quote.cryptoName,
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
            saveSelectedQuote: () => buyFormActions.formSubmitted({ quote, receive }),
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
