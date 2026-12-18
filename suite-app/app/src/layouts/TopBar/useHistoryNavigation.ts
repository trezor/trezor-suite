import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { injectSuiteRouterHistory, selectCanNavigate } from '@suite/router';
import { useServices } from '@trezor/dependency-injection';

type HistoryNavigation = {
    canGoBack: boolean;
    canGoForward: boolean;
    goBack: () => void;
    goForward: () => void;
};

/** Steps through the pages visited in Suite, the way the back and forward of a browser do. */
export const useHistoryNavigation = (): HistoryNavigation => {
    const { suiteRouterHistory } = useServices(injectSuiteRouterHistory);
    const canNavigate = useSelector(selectCanNavigate);

    const [availability, setAvailability] = useState(() => ({
        canGoBack: suiteRouterHistory.canGoBack(),
        canGoForward: suiteRouterHistory.canGoForward(),
    }));

    useEffect(
        () =>
            suiteRouterHistory.listen(() =>
                setAvailability({
                    canGoBack: suiteRouterHistory.canGoBack(),
                    canGoForward: suiteRouterHistory.canGoForward(),
                }),
            ),
        [suiteRouterHistory],
    );

    return {
        canGoBack: canNavigate && availability.canGoBack,
        canGoForward: canNavigate && availability.canGoForward,
        goBack: () => suiteRouterHistory.back(),
        goForward: () => suiteRouterHistory.forward(),
    };
};
