import { createContext, useContext } from 'react';

import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { type TradingFlowReturnRoute, tradingFlowActions } from './tradingFlowReducer';

export const TradingFlowReturnRouteContext = createContext<TradingFlowReturnRoute | undefined>(
    undefined,
);

export const useStartTradingFlow = () => {
    const { dispatch } = useServices(injectDispatch);
    const returnRoute = useContext(TradingFlowReturnRouteContext);

    return () => {
        dispatch(tradingFlowActions.setReturnRoute(returnRoute));
    };
};
