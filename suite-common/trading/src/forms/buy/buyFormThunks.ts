import { type CryptoId } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { getCachedBuyFormAssetDecimals } from './buyFormCatalogs';
import {
    type BuyFormSelectorState,
    selectBuyFormCryptoId,
    selectBuyFormIsAssetAmountInSats,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import { tradingBuyActions } from '../../reducers/buyReducer';
import {
    type TradingFormAccountRootState,
    selectTradingBuyAccountKey,
    selectTradingFormAccount,
} from '../../selectors/tradingSelectors';
import { cryptoIdToNetworkSymbol, getNetworkDecimalsWithFallback } from '../../utils';

const BUY_FORM_THUNK_PREFIX = '@suite-common/trading/buyForm';

export type ChangeBuyFormAssetThunkState = BuyFormSelectorState;

export type ChangeBuyFormAssetThunkDeps = WithServices<QueryClientDep>;

export const changeBuyFormAssetThunk = createThunk<
    void,
    CryptoId,
    { state: ChangeBuyFormAssetThunkState; extra: ChangeBuyFormAssetThunkDeps }
>(`${BUY_FORM_THUNK_PREFIX}/changeAsset`, (cryptoId, { dispatch, getState, extra }) => {
    const previousCryptoId = selectBuyFormCryptoId(getState());
    const wasAmountInSats = selectBuyFormIsAssetAmountInSats(getState(), previousCryptoId);
    const isAmountInSats = selectBuyFormIsAssetAmountInSats(getState(), cryptoId);

    dispatch(
        buyFormActions.assetChanged({
            cryptoId,
            cryptoDecimals: isAmountInSats
                ? 0
                : getCachedBuyFormAssetDecimals(extra.services.queryClient, getState(), cryptoId),
            amountUnitChange:
                wasAmountInSats === isAmountInSats
                    ? undefined
                    : {
                          isAmountInSats,
                          decimals: getNetworkDecimalsWithFallback(
                              cryptoIdToNetworkSymbol(isAmountInSats ? cryptoId : previousCryptoId),
                          ),
                      },
        }),
    );
});

export type OpenBuyFormThunkState = TradingFormAccountRootState;

export const openBuyFormThunk = createThunk<void, void, { state: OpenBuyFormThunkState }>(
    `${BUY_FORM_THUNK_PREFIX}/open`,
    (_, { dispatch, getState }) => {
        const account = selectTradingFormAccount(getState(), 'buy');

        // TODO: the buy account still lives in wallet.trading. Move it out of the wallet with the asset
        // picker (#36643).
        if (account && !selectTradingBuyAccountKey(getState())) {
            dispatch(tradingBuyActions.setTradingAccountKey(account.key));
        }

        dispatch(buyFormActions.opened());
    },
);
