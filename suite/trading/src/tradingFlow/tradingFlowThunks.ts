import {
    type GotoPayload,
    type GotoThunkDeps,
    type GotoThunkState,
    gotoThunk,
} from '@suite/router';
import { createThunk } from '@trezor/redux-utils';

import { type TradingFlowRootState, selectTradingFlowReturnRoute } from './tradingFlowReducer';

type LeaveTradingFlowThunkParams = {
    fallback: GotoPayload;
};

type LeaveTradingFlowThunkState = GotoThunkState & TradingFlowRootState;

type LeaveTradingFlowThunkDeps = GotoThunkDeps;

export const leaveTradingFlowThunk = createThunk<
    void,
    LeaveTradingFlowThunkParams,
    { state: LeaveTradingFlowThunkState; extra: LeaveTradingFlowThunkDeps }
>('@suite/trading/tradingFlow/leaveTradingFlow', ({ fallback }, { dispatch, getState }) => {
    const returnRoute = selectTradingFlowReturnRoute(getState());

    dispatch(gotoThunk(returnRoute ?? fallback));
});
