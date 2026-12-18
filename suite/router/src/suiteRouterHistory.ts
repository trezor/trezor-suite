import { type History } from 'history';

import type { RouterPath } from './router';

type LocationPushState = Record<string, unknown>;

// This is a Listener from history package
type Listener = (_: { location: RouterPath; action: 'PUSH' | 'POP' | 'REPLACE' }) => void;

export type SuiteRouterHistory = {
    getLocation: () => RouterPath;
    navigate: (to: Partial<RouterPath>, state?: LocationPushState) => void;
    // swaps the current entry for the given location, so a back skips the one it stood in for
    replace: (to: Partial<RouterPath>, state?: LocationPushState) => void;
    // returns false when the current entry was not opened from Suite, so there is nothing to go back to
    back: () => boolean;
    // returns false when no entry was left behind by going back, so there is nothing to go forward to
    forward: () => boolean;
    canGoBack: () => boolean;
    canGoForward: () => boolean;
    // calling .listen(listener) returns a cleanup function
    listen: (listener: Listener) => () => void;
};

export type SuiteRouterHistoryDep = {
    suiteRouterHistory: SuiteRouterHistory;
};

export const injectSuiteRouterHistory = (services: any): SuiteRouterHistoryDep => ({
    suiteRouterHistory: services.suiteRouterHistory,
});

export type SuiteRouterHistoryDeps = {
    history: History;
};

export type HistoryDep = {
    history: History;
};

export const asSuiteRouterHistoryService = <TServices>(services: TServices) =>
    services as TServices & SuiteRouterHistoryDep;
