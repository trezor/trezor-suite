import { type CryptoId } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { getCachedBuyFormAssetDecimals } from './buyFormCatalogs';
import { getBuyFormQuote } from './buyFormQuoteSelection';
import {
    type BuyFormSelectorState,
    selectBuyForm,
    selectBuyFormCryptoId,
    selectBuyFormIsAssetAmountInSats,
} from './buyFormSelectors';
import { type BuyFormRootState, buyFormActions } from './buyFormSlice';
import { type BuyQuotesParams, getBuyQuotesQueryState } from '../../queries/buy/buyQuotesQuery';
import { tradingBuyActions } from '../../reducers/buyReducer';
import {
    type TradingFormAccountRootState,
    selectTradingAccountKeyByTradeType,
    selectTradingFormAccount,
} from '../../selectors/tradingSelectors';
import { cryptoIdToNetworkSymbol, getNetworkDecimalsWithFallback } from '../../utils';
import { quotesReceived } from '../tradingFormsActions';

const BUY_FORM_THUNK_PREFIX = '@suite-common/trading/buyForm';

type ApplyBuyQuotesThunkState = BuyFormRootState;

type ApplyBuyQuotesThunkDeps = WithServices<QueryClientDep>;

export const applyBuyQuotesThunk = createThunk<
    void,
    BuyQuotesParams,
    { state: ApplyBuyQuotesThunkState; extra: ApplyBuyQuotesThunkDeps }
>(`${BUY_FORM_THUNK_PREFIX}/applyQuotes`, (params, { dispatch, getState, extra }) => {
    const query = getBuyQuotesQueryState(extra.services.queryClient, params);
    const form = selectBuyForm(getState());

    if (!form.isOpen || query?.fetchStatus !== 'idle') {
        return;
    }

    if (query.status === 'error') {
        dispatch(buyFormActions.quoteUpdated(undefined));
        dispatch(tradingBuyActions.setAmountLimits(undefined));
        dispatch(
            notificationsActions.addToast({ type: 'trading-error', errorCode: 'no_response' }),
        );

        return;
    }

    if (!query.data) {
        return;
    }

    const { quotes, amountLimits } = query.data;
    dispatch(buyFormActions.quoteUpdated(getBuyFormQuote(quotes, form)));
    dispatch(tradingBuyActions.saveQuoteRequest(params.request));
    dispatch(tradingBuyActions.setAmountLimits(amountLimits));
    dispatch(quotesReceived({ type: 'buy', count: quotes.length, input: form.amountInput }));
});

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
                          networkDecimals: getNetworkDecimalsWithFallback(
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

        if (account && !selectTradingAccountKeyByTradeType(getState(), 'buy')) {
            dispatch(tradingBuyActions.setTradingAccountKey(account.key));
        }

        dispatch(buyFormActions.opened());
    },
);
