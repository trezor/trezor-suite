import { type CryptoId } from 'invity-api';

import { type AddressValidatorDep } from '@suite-common/networks';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import {
    type BuyFormSelectorState,
    selectBuyFormAssetDecimals,
    selectBuyFormCanUseExternalAddress,
    selectBuyFormNetworkSymbol,
    selectBuyFormReceive,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import {
    selectTradingBuyExtraField,
    selectTradingBuyReceiveAccountKey,
    selectTradingBuyReceiveAddress,
} from '../../selectors/tradingSelectors';
import { tradingThunks } from '../../thunks/common';
import {
    type LoadInitialDataThunkDeps,
    type LoadInitialDataThunkState,
} from '../../thunks/common/loadInitialDataThunk';
import { isReceiveAddressValid } from '../../utils/exchange/receiveAddressCoherence';

export const BUY_FORM_THUNK_PREFIX = '@suite-common/trading/buyForm';

export type ChangeBuyFormAssetThunkState = BuyFormSelectorState;

export const changeBuyFormAssetThunk = createThunk<
    void,
    CryptoId,
    { state: ChangeBuyFormAssetThunkState }
>(`${BUY_FORM_THUNK_PREFIX}/changeAsset`, (cryptoId, { dispatch, getState }) => {
    dispatch(
        buyFormActions.assetChanged({
            cryptoId,
            cryptoDecimals: selectBuyFormAssetDecimals(getState(), cryptoId),
        }),
    );
});

export type RestoreBuyFormReceiveAddressThunkState = BuyFormSelectorState;

export type RestoreBuyFormReceiveAddressThunkDeps = WithServices<{
    networks: AddressValidatorDep;
}>;

export const restoreBuyFormReceiveAddressThunk = createThunk<
    void,
    void,
    {
        state: RestoreBuyFormReceiveAddressThunkState;
        extra: RestoreBuyFormReceiveAddressThunkDeps;
    }
>(`${BUY_FORM_THUNK_PREFIX}/restoreReceiveAddress`, (_, { dispatch, getState, extra }) => {
    const persistedAddress = selectTradingBuyReceiveAddress(getState());
    const networkSymbol = selectBuyFormNetworkSymbol(getState());

    if (
        selectBuyFormReceive(getState()) ||
        selectTradingBuyReceiveAccountKey(getState()) ||
        !persistedAddress ||
        !networkSymbol ||
        !selectBuyFormCanUseExternalAddress(getState())
    ) {
        return;
    }

    if (
        !isReceiveAddressValid(
            extra.services.networks.addressValidator,
            persistedAddress,
            networkSymbol,
        )
    ) {
        return;
    }

    dispatch(
        buyFormActions.externalReceiveAddressChanged({
            address: persistedAddress,
            extraField: selectTradingBuyExtraField(getState()),
        }),
    );
});

export type OpenBuyFormThunkState = RestoreBuyFormReceiveAddressThunkState &
    LoadInitialDataThunkState;

export type OpenBuyFormThunkDeps = RestoreBuyFormReceiveAddressThunkDeps & LoadInitialDataThunkDeps;

export const openBuyFormThunk = createThunk<
    void,
    void,
    { state: OpenBuyFormThunkState; extra: OpenBuyFormThunkDeps }
>(`${BUY_FORM_THUNK_PREFIX}/open`, (_, { dispatch }) => {
    dispatch(buyFormActions.opened());
    dispatch(tradingThunks.loadInitialDataThunk({ activeSection: 'buy' }));
    dispatch(restoreBuyFormReceiveAddressThunk());
});
