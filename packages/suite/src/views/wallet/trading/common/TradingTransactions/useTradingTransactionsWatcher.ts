import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceKey } from '@suite-common/suite-types';
import { type TradingRootStateWithDeviceAndAccounts, tradingThunks } from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { useFreshRef } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { selectDeviceTradesToWatchByAccount } from '#src/selectors/wallet/tradesToWatchSelectors';

export const TRADING_TRANSACTIONS_REFRESH_INTERVAL_MS = 30_000;

export const useTradingTransactionsWatcher = (deviceKey: DeviceKey | undefined) => {
    const tradesByAccount = useSelector((state: TradingRootStateWithDeviceAndAccounts) =>
        selectDeviceTradesToWatchByAccount(state, deviceKey),
    );
    const { dispatch } = useServices(injectDispatch);
    const tradesByAccountRef = useFreshRef(tradesByAccount);
    const isRefreshingRef = useRef(false);
    const refreshCountRef = useRef(0);

    useEffect(() => {
        let isActive = true;

        const refreshTrades = async () => {
            if (isRefreshingRef.current || tradesByAccountRef.current.length === 0) {
                return;
            }

            isRefreshingRef.current = true;
            const refreshCount = refreshCountRef.current;
            refreshCountRef.current += 1;

            try {
                for (const { account, trades } of tradesByAccountRef.current) {
                    for (const trade of trades) {
                        if (!isActive) {
                            return;
                        }

                        await dispatch(
                            tradingThunks.watchTradeThunk({ account, trade, refreshCount }),
                        );
                    }
                }
            } finally {
                isRefreshingRef.current = false;
            }
        };

        refreshTrades();
        const interval = setInterval(refreshTrades, TRADING_TRANSACTIONS_REFRESH_INTERVAL_MS);

        return () => {
            isActive = false;
            clearInterval(interval);
        };
    }, [dispatch, tradesByAccountRef]);
};
