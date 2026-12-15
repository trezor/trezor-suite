import { type UnknownAction } from '@reduxjs/toolkit';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { routerLocationChange } from '@suite/router';
import { type TorRootState, selectIsTorEnabled } from '@suite/tor';
import {
    type GeolocationRootState,
    fetchCountryCodeThunk,
    selectCountryCode,
} from '@suite-common/geolocation';
import { type QueryClientDep, tradingQueryKeys } from '@suite-common/react-query';
import { tradingQuotesReceived } from '@suite-common/trading';
import { type WithServices, createMiddlewareWithExtraDeps } from '@trezor/redux-utils';

import { shouldFetchCountryCode } from './geolocation';

type TradingMiddlewareState = GeolocationRootState & TorRootState;

export const tradingMiddleware = createMiddlewareWithExtraDeps<
    WithServices<DesktopAnalyticsDep & QueryClientDep>,
    UnknownAction,
    TradingMiddlewareState
>((action, { dispatch, next, getState, extra }) => {
    if (
        routerLocationChange.match(action) &&
        selectCountryCode(getState()) == null &&
        shouldFetchCountryCode(action.payload.route?.name)
    ) {
        dispatch(fetchCountryCodeThunk());
    }

    if (tradingQuotesReceived.match(action)) {
        extra.services.analytics.report({
            type: events.tradeReceivedQuotesEvent.name,
            payload: action.payload,
        });
    }

    const wasTorEnabled = selectIsTorEnabled(getState());
    const result = next(action);

    if (selectIsTorEnabled(getState()) !== wasTorEnabled) {
        extra.services.queryClient.resetQueries({ queryKey: tradingQueryKeys.catalogs() });
    }

    return result;
});
