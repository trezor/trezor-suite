import {
    getAppWithParams,
    injectSuiteRouterHistory,
    selectIsForegroundApp,
    selectRouterParams,
} from '@suite/router';
import { useServices } from '@trezor/dependency-injection';

import { useSelector } from './useSelector';

// A foreground app, as the device switcher, writes its own params into the router state while the
// page behind it stays mounted. The page keeps reading the params of its own location, which the
// history still holds, as the app router resolves the page it keeps rendering. The params are of
// the shape of whichever route they belong to, so the page parses them as it does the router's.
export const useBackgroundRouteParams = () => {
    const params = useSelector(selectRouterParams);
    const isForegroundApp = useSelector(selectIsForegroundApp);
    const { suiteRouterHistory } = useServices(injectSuiteRouterHistory);

    return isForegroundApp ? getAppWithParams(suiteRouterHistory.getLocation()).params : params;
};
