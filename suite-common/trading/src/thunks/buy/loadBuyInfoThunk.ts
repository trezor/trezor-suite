import { createThunk } from '@trezor/redux-utils';

import { TRADING_BUY_THUNK_PREFIX } from '../../constants';
import { fetchTradingBuyCatalog } from '../../queries/catalogs/useTradingBuyCatalogQuery';
import { type BuyInfo } from '../../reducers/buyReducer';

export const loadBuyInfoThunk = createThunk<BuyInfo, void, void>(
    `${TRADING_BUY_THUNK_PREFIX}/loadInfo`,
    async (_, { fulfillWithValue }) => fulfillWithValue(await fetchTradingBuyCatalog()),
);
