import { type SellFiatTrade } from 'invity-api';

import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type QueryClientDep } from '@suite-common/react-query';
import {
    type HandleSellTradeThunkDeps,
    type TradingFormAccountRootState,
    getCachedTradingSellCatalog,
    selectTradingComposedTransactionInfo,
    selectTradingSellQuotesRequest,
    selectTradingSendAccount,
    sellThunks,
} from '@suite-common/trading';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { buildSellReturnUrl } from '#src/utils/wallet/trading/buildSellReturnUrl';

import { submitRequestFormThunk } from '../tradingCommonActions';

type RequestSellTradeThunkParams = { quote: SellFiatTrade };

export type RequestSellTradeThunkState = TradingFormAccountRootState;

export type RequestSellTradeThunkDeps = WithServices<
    DesktopApiDep<'getHttpReceiverAddress'> & QueryClientDep
> &
    HandleSellTradeThunkDeps;

export const requestSellTradeThunk = createThunk<
    void,
    RequestSellTradeThunkParams,
    { state: RequestSellTradeThunkState; extra: RequestSellTradeThunkDeps }
>('trading/sell/requestTrade', async ({ quote }, { dispatch, getState, extra }) => {
    const account = selectTradingSendAccount(getState(), 'sell');

    if (!account) {
        return;
    }

    const returnUrl = await buildSellReturnUrl({
        desktopApi: extra.services.desktopApi,
        quote,
        account,
        sellCatalog: getCachedTradingSellCatalog(extra.services.queryClient),
        quotesRequest: selectTradingSellQuotesRequest(getState()),
        composedInfo: selectTradingComposedTransactionInfo(getState()),
    });

    if (!returnUrl) {
        return;
    }

    await dispatch(
        sellThunks.handleTradeThunk({
            account,
            trade: quote,
            returnUrl,
            processResponseData: response => {
                dispatch(submitRequestFormThunk(response.tradeForm?.form));
            },
        }),
    );
});
