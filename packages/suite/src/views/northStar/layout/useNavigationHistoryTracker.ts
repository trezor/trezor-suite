import { useEffect, useRef } from 'react';

import { injectSuiteRouterHistory } from '@suite/router';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { northStarActions } from '../state/northStarSlice';

// The history library numbers its entries in the browser's history state.
const getHistoryIndex = (): number | undefined => {
    const { state } = window.history;

    return typeof state === 'object' &&
        state !== null &&
        'idx' in state &&
        typeof state.idx === 'number'
        ? state.idx
        : undefined;
};

/**
 * Follows the browser history so Back and Forward know whether they lead anywhere. Only page
 * changes are entries: the side panel and tabs never touch the history.
 */
export const useNavigationHistoryTracker = () => {
    const { suiteRouterHistory, dispatch } = useServices(injectSuiteRouterHistory, injectDispatch);
    const lastIndex = useRef(getHistoryIndex());

    useEffect(
        () =>
            suiteRouterHistory.listen(({ action }) => {
                const index = getHistoryIndex();

                if (action === 'PUSH') {
                    dispatch(northStarActions.pushHistoryEntry());
                } else if (
                    action === 'POP' &&
                    index !== undefined &&
                    lastIndex.current !== undefined
                ) {
                    dispatch(northStarActions.moveInHistory(index - lastIndex.current));
                }

                lastIndex.current = index;
            }),
        [dispatch, suiteRouterHistory],
    );
};
