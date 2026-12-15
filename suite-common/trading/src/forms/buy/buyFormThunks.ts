import { type CryptoId } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { getCachedBuyFormAssetDecimals } from './buyFormCatalogs';
import { type BuyFormSelectorState } from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import { tradingBuyActions } from '../../reducers/buyReducer';
import {
    type TradingFormAccountRootState,
    selectTradingAccountKeyByTradeType,
    selectTradingFormAccount,
} from '../../selectors/tradingSelectors';

const BUY_FORM_THUNK_PREFIX = '@suite-common/trading/buyForm';

export type ChangeBuyFormAssetThunkState = BuyFormSelectorState;

export type ChangeBuyFormAssetThunkDeps = WithServices<QueryClientDep>;

export const changeBuyFormAssetThunk = createThunk<
    void,
    CryptoId,
    { state: ChangeBuyFormAssetThunkState; extra: ChangeBuyFormAssetThunkDeps }
>(`${BUY_FORM_THUNK_PREFIX}/changeAsset`, (cryptoId, { dispatch, getState, extra }) => {
    dispatch(
        buyFormActions.assetChanged({
            cryptoId,
            cryptoDecimals: getCachedBuyFormAssetDecimals(
                extra.services.queryClient,
                getState(),
                cryptoId,
            ),
        }),
    );
});

export type OpenBuyFormThunkState = TradingFormAccountRootState;

export const openBuyFormThunk = createThunk<void, void, { state: OpenBuyFormThunkState }>(
    `${BUY_FORM_THUNK_PREFIX}/open`,
    (_, { dispatch, getState }) => {
        const account = selectTradingFormAccount(getState(), 'buy');

        if (account && !selectTradingAccountKeyByTradeType(getState(), 'buy')) {
            dispatch(tradingBuyActions.setTradingAccountKey(account.key));
        }

        dispatch(buyFormActions.opened());
    },
);
