import {
    TRADING_ANONYMOUS_ID,
    selectTradingBuyReceiveAccount,
    tradeApi,
    tradingThunks,
} from '@suite-common/trading';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { createThunk } from '@trezor/redux-utils';

import { type TradingRootState } from '../reducers';
import { selectActiveTradingType } from '../selectors/commonSelectors';
import { selectExchangeSelectedSendAccount } from '../selectors/exchangeSelectors';
import { selectSellSelectedSendAccount } from '../selectors/sellSelectors';

const NATIVE_TRADING_THUNK_PREFIX = 'trading/native';

export type UpdateTradeApiKeyThunkState = TradingRootState & AccountsRootState;

export const updateTradeApiKeyThunk = createThunk<
    void,
    void,
    { state: UpdateTradeApiKeyThunkState }
>(`${NATIVE_TRADING_THUNK_PREFIX}/updateTradeApiKey`, (_, { dispatch, getState }) => {
    const activeTradingType = selectActiveTradingType(getState());

    if (activeTradingType === 'buy') {
        dispatch(
            tradingThunks.setTradeApiKeyThunk({
                account: selectTradingBuyReceiveAccount(getState()),
            }),
        );

        return;
    }

    if (activeTradingType !== 'sell' && activeTradingType !== 'exchange') {
        return;
    }

    const account =
        activeTradingType === 'sell'
            ? selectSellSelectedSendAccount(getState())
            : selectExchangeSelectedSendAccount(getState());

    if (account) {
        dispatch(tradingThunks.setTradeApiKeyThunk({ account }));
    } else {
        tradeApi.createAnonymousApiKey(TRADING_ANONYMOUS_ID);
    }
});
