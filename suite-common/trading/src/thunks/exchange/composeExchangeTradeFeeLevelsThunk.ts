import { isRejected } from '@reduxjs/toolkit';

import { type QueryClientDep } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { buildExchangeComposeInputs } from './buildExchangeComposeInputs';
import { TRADING_EXCHANGE_THUNK_PREFIX } from '../../constants';
import { getCachedTradingExchangeProviders } from '../../queries/catalogs/useTradingExchangeCatalogQuery';
import { tradingActions } from '../../reducers/tradingCommonReducer';
import {
    selectTradingExchangeActiveTrade,
    selectTradingExchangeReceiveAccountKey,
    selectTradingExchangeSelectedQuote,
} from '../../selectors/tradingSelectors';
import type { TradingError } from '../../types';
import { getTradingFormState } from '../../utils';
import { hasEip712SignDataType } from '../../utils/exchange/exchangeUtils';
import {
    type ComposeTradingTransactionThunkState,
    composeTradingTransactionThunk,
} from '../common/composeTradingTransactionThunk';

export type ComposeExchangeTradeFeeLevelsThunkProps = {
    account: Account;
    decimals: number;
    shouldSendInSats: boolean | undefined;
};

export type ComposeExchangeTradeFeeLevelsThunkState = ComposeTradingTransactionThunkState;

export type ComposeExchangeTradeFeeLevelsThunkDeps = WithServices<QueryClientDep>;

export const composeExchangeTradeFeeLevelsThunk = createThunk<
    string[] | undefined,
    ComposeExchangeTradeFeeLevelsThunkProps,
    {
        state: ComposeExchangeTradeFeeLevelsThunkState;
        rejectValue: TradingError | undefined;
        extra: ComposeExchangeTradeFeeLevelsThunkDeps;
    }
>(
    `${TRADING_EXCHANGE_THUNK_PREFIX}/composeTradeFeeLevels`,
    async (
        { account, decimals, shouldSendInSats },
        { dispatch, getState, signal, rejectWithValue, extra },
    ) => {
        const selectedQuote = selectTradingExchangeSelectedQuote(getState());
        const activeTrade = selectTradingExchangeActiveTrade(getState());
        const selectedTrade = activeTrade?.data ?? selectedQuote;

        if (!selectedTrade || hasEip712SignDataType(selectedTrade)) {
            return;
        }

        const composeInputs = buildExchangeComposeInputs({
            selectedQuote,
            selectedTrade,
            networkType: account.networkType,
            decimals,
            shouldSendInSats,
        });

        if (!composeInputs) {
            return;
        }

        const { recomposeInputs, trade } = composeInputs;
        const composeResult = await dispatch(
            composeTradingTransactionThunk({
                account,
                ...recomposeInputs,
                setMaxOutputId: undefined,
                tradingFormState: getTradingFormState({
                    activeSection: 'exchange',
                    providers: getCachedTradingExchangeProviders(extra.services.queryClient),
                    trade,
                    isSlip24Active: false,
                    sendAccountKey: account.key,
                    receiveAccountKey: selectTradingExchangeReceiveAccountKey(getState()),
                }),
            }),
        );

        if (isRejected(composeTradingTransactionThunk)(composeResult)) {
            const composableFeeLevels = composeResult.payload?.composableFeeLevels;

            return composableFeeLevels ?? rejectWithValue(composeResult.payload);
        }

        if (signal.aborted) {
            return;
        }

        const { formState, precomposedTransaction } = composeResult.payload;

        dispatch(
            tradingActions.saveComposedTransactionInfo({
                selectedFee: formState.selectedFee,
                composed: precomposedTransaction,
            }),
        );
    },
);
