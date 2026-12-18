import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type GotoThunkDeps, type GotoThunkState, gotoThunk } from '@suite/router';
import {
    type SelectBuyQuoteThunkDeps,
    type TradingFormAccountRootState,
    buyFormActions,
    buyThunks,
    cryptoIdToNetworkSymbolAndContractAddress,
    getCachedBuyFormBuyInfo,
    getCachedBuyProvider,
    getCachedTradingCoinInfo,
    selectBuyFormInstanceId,
    selectBuyFormIsOpen,
    selectBuyFormReceiveExtraField,
    selectSelectedBuyQuote,
    selectTradingActiveSection,
    selectTradingBuyAccountKey,
    selectTradingBuyQuotesRequest,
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

    if (!quote || !selectBuyFormIsSubmittable(getState(), getCachedBuyFormBuyInfo(queryClient))) {
        return;
    }

    const quotesRequest = selectTradingBuyQuotesRequest(getState());
    const account = selectTradingFormAccount(getState(), 'buy');
    const receiveAccount = selectBuyFormReceiveAccount(getState());
    const address = selectBuyFormReceiveAddress(getState());
    const provider = getCachedBuyProvider(queryClient, quote.exchange);

    if (!quotesRequest || !provider || !account || !address) {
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
        { ...quotesRequest, paymentMethod: quote.paymentMethod },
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
            exchangeName: quote.exchange,
            paymentMethod: quote.paymentMethod,
            countryOfResidence: quotesRequest.country,
        },
    });

    // Provider login submits a trade before a quote can be selected.
    if (!quote.quoteId) {
        dispatch(tradingThunks.setTradeApiKeyThunk({ account: receiveAccount ?? undefined }));
    }

    await dispatch(
        buyThunks.selectQuoteThunk({
            quote,
            saveSelectedQuote: selected =>
                buyFormActions.quoteSelected({ quote: selected, receive }),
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
