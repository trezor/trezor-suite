import { useEffect } from 'react';

import { leaveTradingFlowThunk } from '@suite/trading';
import {
    selectTradingExchangeActiveTrade,
    selectTradingExchangeIsFromRedirect,
    selectTradingExchangeQuotesRequest,
    selectTradingExchangeTransactionId,
    tradingExchangeActions,
    tradingThunks,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

export const useTradingExchangeConfirm = () => {
    const { dispatch } = useServices(injectDispatch);

    const trade = useSelector(selectTradingExchangeActiveTrade);
    const quotesRequest = useSelector(selectTradingExchangeQuotesRequest);
    const isFromRedirect = useSelector(selectTradingExchangeIsFromRedirect);
    const transactionId = useSelector(selectTradingExchangeTransactionId);

    useEffect(() => {
        dispatch(tradingThunks.loadInitialDataThunk({ activeSection: 'exchange' }));
    }, [dispatch]);

    useEffect(() => {
        if (!quotesRequest) {
            dispatch(
                leaveTradingFlowThunk({
                    fallback: { routeName: 'wallet-trading-exchange' },
                }),
            );
        }
    }, [quotesRequest, dispatch]);

    useEffect(() => {
        if (isFromRedirect) {
            if (transactionId && trade) {
                dispatch(tradingExchangeActions.saveSelectedQuote(trade.data));
                dispatch(tradingExchangeActions.setFormStep('SEND_TRANSACTION'));
                if (trade.sendAccountKey) {
                    dispatch(tradingExchangeActions.setTradingAccountKey(trade.sendAccountKey));
                }
            }

            dispatch(tradingExchangeActions.setIsFromRedirect(false));
        }
    }, [isFromRedirect, trade, transactionId, dispatch]);
};
