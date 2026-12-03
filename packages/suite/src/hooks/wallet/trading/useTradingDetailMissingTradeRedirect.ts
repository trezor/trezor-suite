import { useEffect } from 'react';

import { leaveTradingFlowThunk } from '@suite/trading';
import { type TradingTransaction, type TradingType } from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { getTradingFormRoute } from '#src/views/wallet/trading/common/TradingLayout/tradingPageHeaderUtils';

export const useTradingDetailMissingTradeRedirect = (
    tradeType: TradingType,
    trade: TradingTransaction | undefined,
) => {
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        if (!trade) {
            dispatch(
                leaveTradingFlowThunk({
                    fallback: { routeName: getTradingFormRoute(tradeType) },
                }),
            );
        }
    }, [dispatch, trade, tradeType]);
};
