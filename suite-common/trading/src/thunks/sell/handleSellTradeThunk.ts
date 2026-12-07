import { type SellFiatTrade, type SellFiatTradeResponse } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { TRADING_SELL_THUNK_PREFIX } from '../../constants';
import { getCachedTradingSellProvider } from '../../queries/catalogs/useTradingSellCatalogQuery';
import { tradingSellActions } from '../../reducers/sellReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import { tradeApi } from '../../tradeApi';
import { getUnusedAddressFromAccount } from '../../utils';
import { logErrorThunk } from '../common/logErrorThunk';

export type HandleSellTradeThunkProps = {
    account: Account;
    trade: SellFiatTrade;
    returnUrl: string;

    processResponseData: (response: SellFiatTradeResponse) => void;
};

export type HandleSellTradeThunkState = TradingRootState;

export type HandleSellTradeThunkDeps = WithServices<QueryClientDep>;

export const handleSellTradeThunk = createThunk<
    SellFiatTrade | undefined,
    HandleSellTradeThunkProps,
    { state: HandleSellTradeThunkState; extra: HandleSellTradeThunkDeps }
>(
    `${TRADING_SELL_THUNK_PREFIX}/handleTrade`,
    async (
        { account, trade, returnUrl, processResponseData },
        { dispatch, fulfillWithValue, extra },
    ) => {
        const provider = getCachedTradingSellProvider(extra.services.queryClient, trade.exchange);

        if (!provider) {
            console.warn('doSellTrade: No provider found');

            return;
        }

        const apiKey = tradeApi.getCurrentApiKey();
        const response = await tradeApi.doSellTrade({
            trade: { ...trade, refundAddress: getUnusedAddressFromAccount(account).address },
            returnUrl,
        });

        if (!response.trade) {
            dispatch(
                logErrorThunk({
                    errorMessage: 'No response from the server',
                    tradingType: 'sell',
                }),
            );

            return;
        }

        if (response.trade.error && response.trade.status !== 'LOGIN_REQUEST') {
            dispatch(
                logErrorThunk({
                    errorMessage: response.trade.error,
                    tradingType: 'sell',
                }),
            );

            return;
        }

        const shouldHandledAdditionalOperation =
            response.trade.status === 'LOGIN_REQUEST' ||
            response.trade.status === 'SITE_ACTION_REQUEST' ||
            (response.trade.status === 'SUBMITTED' && provider.flow === 'PAYMENT_GATE');

        if (!shouldHandledAdditionalOperation) {
            return fulfillWithValue(response.trade);
        }

        if (provider.flow === 'PAYMENT_GATE') {
            dispatch(
                tradingActions.saveTrade({
                    tradeType: 'sell',
                    data: response.trade,
                    date: new Date().toISOString(),
                    key: response.trade.orderId,
                    sendAccountKey: account.key,
                    apiKey,
                }),
            );
            dispatch(tradingSellActions.saveTransactionId(response.trade.orderId));
            dispatch(tradingSellActions.saveSelectedQuote(response.trade));
            dispatch(tradingSellActions.setFormStep('SEND_TRANSACTION'));
        }

        if (response.tradeForm?.form) {
            processResponseData(response);
        }
    },
);
