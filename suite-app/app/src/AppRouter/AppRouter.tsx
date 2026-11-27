import { type ComponentType, createElement, memo } from 'react';

import {
    type PageName,
    injectSuiteRouterHistory,
    resolveEffectiveBackgroundRouteName,
    resolvePageName,
    selectRoute,
    selectRouteName,
} from '@suite/router';
import { useServices } from '@trezor/dependency-injection';
import { TradingRouteGuard, useSelector } from '@trezor/suite';

type AppRouterProps = {
    components: Record<PageName, ComponentType>;
};

export const AppRouter = memo(({ components }: AppRouterProps) => {
    const routeName = useSelector(selectRouteName);
    const route = useSelector(selectRoute);
    const { suiteRouterHistory } = useServices(injectSuiteRouterHistory);

    const resolvedRouteName =
        resolveEffectiveBackgroundRouteName(route, suiteRouterHistory.getLocation()) ?? routeName;
    const pageName = resolvePageName(resolvedRouteName);

    return (
        <TradingRouteGuard routeName={pageName}>
            {createElement(components[pageName])}
        </TradingRouteGuard>
    );
});
