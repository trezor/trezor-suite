import { selectAccountByKey, selectIsAmountInSats } from '@suite-common/wallet-core';
import { findToken } from '@suite-common/wallet-utils';
import { createThunk } from '@trezor/redux-utils';

import {
    type SellFormSelectorState,
    selectSellFormAccount,
    selectSellFormCryptoId,
    selectSellFormIsAmountInSats,
    selectSellFormNetworkSymbol,
} from './sellFormSelectors';
import { type SellFormAsset, sellFormActions } from './sellFormSlice';
import { tradingSellActions } from '../../reducers/sellReducer';
import { tradingActions } from '../../reducers/tradingCommonReducer';
import {
    type TradingFormAccountRootState,
    selectTradingFormAccount,
    selectTradingPrefilledFromAccount,
    selectTradingSellAccountKey,
} from '../../selectors/tradingSelectors';
import {
    cryptoIdToNetworkSymbolAndContractAddress,
    getNetworkDecimalsWithFallback,
} from '../../utils';

const SELL_FORM_THUNK_PREFIX = '@suite-common/trading/sellForm';

export type ChangeSellFormAssetThunkState = SellFormSelectorState;

export const changeSellFormAssetThunk = createThunk<
    void,
    SellFormAsset,
    { state: ChangeSellFormAssetThunkState }
>(`${SELL_FORM_THUNK_PREFIX}/changeAsset`, ({ accountKey, cryptoId }, { dispatch, getState }) => {
    const account = selectAccountByKey(getState(), accountKey);
    const isSameAsset =
        selectSellFormAccount(getState())?.key === accountKey &&
        selectSellFormCryptoId(getState()) === cryptoId;

    if (!account || isSameAsset) {
        return;
    }

    const { networkSymbol, contractAddress } = cryptoIdToNetworkSymbolAndContractAddress(cryptoId);
    const previousNetworkSymbol = selectSellFormNetworkSymbol(getState());
    const wasAmountInSats = selectSellFormIsAmountInSats(getState());
    const isAmountInSats = !!selectIsAmountInSats(getState(), networkSymbol);
    const prefilled = selectTradingPrefilledFromAccount(getState());

    if (prefilled.key) {
        dispatch(
            tradingActions.setTradingFromPrefilledAccount({
                key: undefined,
                cryptoId: prefilled.cryptoId,
            }),
        );
    }

    // TODO: share the decimals and the amount unit change with the swap form once it is rebuilt.
    dispatch(
        sellFormActions.assetChanged({
            accountKey,
            cryptoId,
            cryptoDecimals: isAmountInSats
                ? 0
                : (findToken(account.tokens, contractAddress)?.decimals ??
                  getNetworkDecimalsWithFallback(networkSymbol)),
            amountUnitChange:
                wasAmountInSats === isAmountInSats
                    ? undefined
                    : {
                          isAmountInSats,
                          decimals: getNetworkDecimalsWithFallback(
                              isAmountInSats ? networkSymbol : previousNetworkSymbol,
                          ),
                      },
        }),
    );
    dispatch(tradingSellActions.setTradingAccountKey(accountKey));
});

export type OpenSellFormThunkState = TradingFormAccountRootState;

export const openSellFormThunk = createThunk<void, void, { state: OpenSellFormThunkState }>(
    `${SELL_FORM_THUNK_PREFIX}/open`,
    (_, { dispatch, getState }) => {
        const account = selectTradingFormAccount(getState(), 'sell');

        // TODO: the sell account still lives in wallet.trading. Move it into the form state once the
        // confirm screen reads the rebuilt form (#36652).
        if (account && !selectTradingSellAccountKey(getState())) {
            dispatch(tradingSellActions.setTradingAccountKey(account.key));
        }

        dispatch(sellFormActions.opened());
    },
);
