import { type AddressValidatorDep } from '@suite-common/networks';
import {
    cryptoIdToNetworkSymbol,
    isReceiveAddressValid,
    selectTradingBuyExtraField,
    selectTradingBuyReceiveAccountKey,
    selectTradingBuyReceiveAddress,
    tradingBuyActions,
} from '@suite-common/trading';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import {
    type BuyFormSelectorState,
    selectBuyFormCanUseExternalAddress,
    selectBuyFormCryptoId,
    selectBuyFormIsSubmittable,
    selectBuyFormQuote,
    selectBuyFormReceive,
    selectBuyFormReceiveAccountKey,
    selectBuyFormReceiveAddress,
    selectBuyFormReceiveExtraField,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';

const actionPrefix = '@suite/trading/buyForm';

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
>(`${actionPrefix}/restoreReceiveAddress`, (_, { dispatch, getState, extra }) => {
    const persistedAddress = selectTradingBuyReceiveAddress(getState());
    const networkSymbol = cryptoIdToNetworkSymbol(selectBuyFormCryptoId(getState()));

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

export type SubmitBuyFormThunkState = BuyFormSelectorState;

export const submitBuyFormThunk = createThunk<void, void, { state: SubmitBuyFormThunkState }>(
    `${actionPrefix}/submit`,
    (_, { dispatch, getState }) => {
        if (!selectBuyFormIsSubmittable(getState())) {
            return;
        }

        dispatch(tradingBuyActions.saveSelectedQuote(selectBuyFormQuote(getState())));
        dispatch(
            tradingBuyActions.setReceiveAccountKey(selectBuyFormReceiveAccountKey(getState())),
        );
        dispatch(tradingBuyActions.setReceiveAddress(selectBuyFormReceiveAddress(getState())));
        dispatch(tradingBuyActions.setExtraField(selectBuyFormReceiveExtraField(getState())));
    },
);
