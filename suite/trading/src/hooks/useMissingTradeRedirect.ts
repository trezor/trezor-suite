import { useEffect } from 'react';

import { type TradingTransaction, type TradingType } from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { leaveTradingFlowThunk } from '../tradingFlow/tradingFlowThunks';
import { tradingSections } from '../tradingFlow/tradingSections';

export const useMissingTradeRedirect = (
    tradeType: TradingType,
    trade: TradingTransaction | undefined,
) => {
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        if (!trade) {
            dispatch(
                leaveTradingFlowThunk({
                    fallback: { routeName: tradingSections[tradeType].form },
                }),
            );
        }
    }, [dispatch, trade, tradeType]);
};
