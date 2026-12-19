import { useCallback, useEffect, useState } from 'react';
import { useTimeoutFn, useUnmount } from 'react-use';

import {
    TRADE_API_RELOAD_QUOTES_AFTER_SECONDS,
    type TradingTransaction,
    isFinalStatus,
    tradingThunks,
} from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type UseWatchTradeParams = {
    account: Account | undefined;
    trade: TradingTransaction | undefined;
    refreshIntervalSeconds?: number;
};

const shouldRefreshTrade = (trade: TradingTransaction | undefined) =>
    trade?.data.status !== undefined && !isFinalStatus(trade.tradeType, trade.data.status);

export const useWatchTrade = ({
    account,
    trade,
    refreshIntervalSeconds = TRADE_API_RELOAD_QUOTES_AFTER_SECONDS,
}: UseWatchTradeParams) => {
    const { dispatch } = useServices(injectDispatch);
    const [refreshCount, setRefreshCount] = useState(0);
    const invokeRefresh = () => {
        if (shouldRefreshTrade(trade)) {
            setRefreshCount(prevValue => prevValue + 1);
        }
    };
    const [, cancelRefresh, resetRefresh] = useTimeoutFn(
        invokeRefresh,
        refreshIntervalSeconds * 1000,
    );

    useUnmount(() => {
        cancelRefresh();
    });

    const watchTrade = useCallback(async () => {
        if (!trade || !account) return;

        if (shouldRefreshTrade(trade)) {
            cancelRefresh();

            await dispatch(
                tradingThunks.watchTradeThunk({
                    account,
                    trade,
                    refreshCount,
                }),
            );

            resetRefresh();
        }
    }, [account, refreshCount, trade, cancelRefresh, dispatch, resetRefresh]);

    useEffect(() => {
        watchTrade();
    }, [watchTrade]);
};
