import { createThunk } from '@trezor/redux-utils';

import { sellFormActions } from './sellFormSlice';
import { tradingSellActions } from '../../reducers/sellReducer';
import {
    type TradingFormAccountRootState,
    selectTradingFormAccount,
    selectTradingSellAccountKey,
} from '../../selectors/tradingSelectors';

const SELL_FORM_THUNK_PREFIX = '@suite-common/trading/sellForm';

export type OpenSellFormThunkState = TradingFormAccountRootState;

export const openSellFormThunk = createThunk<void, void, { state: OpenSellFormThunkState }>(
    `${SELL_FORM_THUNK_PREFIX}/open`,
    (_, { dispatch, getState }) => {
        const account = selectTradingFormAccount(getState(), 'sell');

        // TODO: the sell account still lives in wallet.trading. Move it out of the wallet with the asset
        // picker (#36643).
        if (account && !selectTradingSellAccountKey(getState())) {
            dispatch(tradingSellActions.setTradingAccountKey(account.key));
        }

        dispatch(sellFormActions.opened());
    },
);
