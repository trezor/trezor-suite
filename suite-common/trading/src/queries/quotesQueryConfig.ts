import { type Store } from '@reduxjs/toolkit';

import { SILENT_QUERY_META } from '@suite-common/react-query';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';

import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../constants';
import { type TradingRootStateWithAccounts } from '../selectors/tradingSelectors';
import { resolveTradeApiKey } from '../thunks/common/setTradeApiKeyThunk';
import { tradeApi } from '../tradeApi';

const QUOTES_REFETCH_INTERVAL_MS = TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000;

export const QUOTES_QUERY_CONFIG = {
    retry: false,
    networkMode: 'always',
    meta: SILENT_QUERY_META,
    staleTime: QUOTES_REFETCH_INTERVAL_MS,
    gcTime: 0,
} as const;

export const getQuotesRefetchInterval = (quotes: unknown[] | undefined) =>
    quotes?.length ? QUOTES_REFETCH_INTERVAL_MS : false;

export const setQuotesTradeApiKey = (
    store: Store<TradingRootStateWithAccounts>,
    accountKey: AccountKey | undefined,
) => {
    // Set before every fetch, refreshes included: watching a trade sets the key of its own account.
    tradeApi.setApiKey(
        resolveTradeApiKey(
            selectAccountByKey(store.getState(), accountKey) ?? undefined,
            store.dispatch,
            store.getState,
        ),
    );
};
