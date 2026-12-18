import { type BuyTrade, type BuyTradeResponse } from 'invity-api';

import { type Account } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';

import { TRADING_BUY_THUNK_PREFIX } from '../../constants';
import { type BuyQuoteSelection } from '../../forms/buy/buyFormSlice';
import { tradingBuyActions } from '../../reducers/buyReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import {
    selectTradingBuyReceiveAccountKey,
    selectTradingBuySelectedQuote,
} from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import {
    getReceiveExtraField,
    getSelectedReceiveAccountKey,
} from '../../utils/receiveSelectionUtils';
import { logErrorThunk } from '../common/logErrorThunk';

type BuyConfirmation =
    | { selection: BuyQuoteSelection; address?: never; extraField?: never }
    | { selection?: never; address: string; extraField?: string };

export type ConfirmTradeThunkProps = BuyConfirmation & {
    returnUrl: string;
    account: Account;

    triggerAnalyticsTradeConfirmation: () => void;
    processResponseData: (response: BuyTradeResponse) => void;
};

export type ConfirmBuyTradeThunkState = TradingRootState;

export const confirmBuyTradeThunk = createThunk<
    BuyTrade | undefined,
    ConfirmTradeThunkProps,
    { state: ConfirmBuyTradeThunkState }
>(
    `${TRADING_BUY_THUNK_PREFIX}/confirmTrade`,
    async (
        {
            selection,
            returnUrl,
            address,
            extraField,
            account,
            triggerAnalyticsTradeConfirmation,
            processResponseData,
        },
        { dispatch, getState },
    ) => {
        const buyTrade = selection ? selection.quote : selectTradingBuySelectedQuote(getState());

        if (!buyTrade) {
            return undefined;
        }

        const receive = selection?.receive;
        const receiveAccountKey = receive
            ? getSelectedReceiveAccountKey(receive)
            : selectTradingBuyReceiveAccountKey(getState());

        dispatch(tradingBuyActions.setIsLoading(true));

        triggerAnalyticsTradeConfirmation();

        const trade = {
            ...buyTrade,
            receiveAddress: receive ? receive.address : address,
            receiveAddressExtraId: receive ? getReceiveExtraField(receive) : extraField,
        };

        const apiKey = tradeApi.getCurrentApiKey();
        const response = await tradeApi.doBuyTrade({
            trade,
            returnUrl,
        });

        if (!response?.trade?.paymentId) {
            dispatch(
                logErrorThunk({
                    errorMessage: 'No response from the server',
                    tradingType: 'buy',
                }),
            );

            dispatch(tradingBuyActions.setIsLoading(false));

            return undefined;
        }

        if (response.trade.error) {
            dispatch(
                logErrorThunk({
                    errorMessage: response.trade.error,
                    tradingType: 'buy',
                }),
            );

            dispatch(tradingBuyActions.setIsLoading(false));

            return undefined;
        }

        dispatch(
            tradingActions.saveTrade({
                tradeType: 'buy',
                date: new Date().toISOString(),
                key: response.trade.paymentId,
                data: response.trade,
                receiveAccountKey,
                selectedAccountKey: account.key,
                apiKey,
            }),
        );

        // response.tradeForm.form should be processed in this callback
        processResponseData(response);

        dispatch(tradingBuyActions.setIsLoading(false));

        return response.trade;
    },
);
