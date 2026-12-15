import { type BuyTrade } from 'invity-api';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type GotoThunkDeps, type GotoThunkState, gotoThunk } from '@suite/router';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type TradingFormAccountRootState,
    buyThunks,
    cryptoIdToNetworkSymbolAndContractAddress,
    selectTradingBuyInfo,
    selectTradingBuyQuotesRequest,
    selectTradingBuyReceiveAccount,
    selectTradingBuyReceiveAddress,
    selectTradingCoinInfoByCryptoId,
    selectTradingFormAccount,
} from '@suite-common/trading';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { createQuoteLink } from '#src/utils/wallet/trading/buyUtils';

import { submitRequestFormThunk } from '../tradingCommonActions';

type SelectBuyQuoteThunkParams = { quote: BuyTrade };

export type SelectBuyQuoteThunkState = GotoThunkState & TradingFormAccountRootState;

export type SelectBuyQuoteThunkDeps = GotoThunkDeps &
    WithServices<DesktopAnalyticsDep & DesktopApiDep<'getHttpReceiverAddress'>>;

export const selectBuyQuoteThunk = createThunk<
    void,
    SelectBuyQuoteThunkParams,
    { state: SelectBuyQuoteThunkState; extra: SelectBuyQuoteThunkDeps }
>('trading/buy/selectQuoteWithAnalytics', async ({ quote }, { dispatch, getState, extra }) => {
    const buyInfo = selectTradingBuyInfo(getState());
    const quotesRequest = selectTradingBuyQuotesRequest(getState());
    const receiveAddress = selectTradingBuyReceiveAddress(getState());
    const account = selectTradingFormAccount(
        getState(),
        'buy',
        selectSelectedDeviceKey(getState()),
    );
    const receiveAccount = selectTradingBuyReceiveAccount(getState());

    const provider = buyInfo && quote.exchange ? buyInfo.providerInfos[quote.exchange] : null;

    if (!quotesRequest || !provider || !receiveAddress || !account) {
        return;
    }

    const returnUrl = await createQuoteLink(
        extra.services,
        { ...quotesRequest, paymentMethod: quote.paymentMethod },
        receiveAccount ?? account,
    );

    const { networkSymbol: cryptoNetworkSymbol, contractAddress: cryptoContractAddress } =
        cryptoIdToNetworkSymbolAndContractAddress(quotesRequest.receiveCurrency);
    const cryptoLabel = selectTradingCoinInfoByCryptoId(
        getState(),
        quotesRequest.receiveCurrency,
    )?.name;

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

    await dispatch(
        buyThunks.selectQuoteThunk({
            quote,
            returnUrl,
            loginRequest: form => {
                dispatch(submitRequestFormThunk(form));
            },
            nextStep: () => {
                dispatch(gotoThunk({ routeName: 'wallet-trading-buy-confirm' }));
            },
        }),
    );
});
