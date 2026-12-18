import { ensureRouterPath, getPrefixedURL, stripPrefixedURL } from './router';
import { type SuiteRouterHistory, type SuiteRouterHistoryDeps } from './suiteRouterHistory';

// Marks entries pushed by Suite, so a back from them lands on a Suite page rather than outside the app.
const SUITE_ENTRY_STATE = { isSuiteEntry: true };

const isSuiteEntry = (state: unknown) =>
    typeof state === 'object' &&
    state !== null &&
    'isSuiteEntry' in state &&
    state.isSuiteEntry === true;

// The position of an entry among those Suite pushed; the entry Suite was opened on counts as zero.
const getEntryIndex = (state: unknown): number =>
    typeof state === 'object' &&
    state !== null &&
    'entryIndex' in state &&
    typeof state.entryIndex === 'number'
        ? state.entryIndex
        : 0;

export const createSuiteRouterHistory = (deps: SuiteRouterHistoryDeps): SuiteRouterHistory => {
    // A push drops every entry ahead of the current one, so the last pushed entry is always the
    // furthest one a forward can reach.
    let lastEntryIndex = getEntryIndex(deps.history.location.state);

    const canGoBack = () => isSuiteEntry(deps.history.location.state);
    const canGoForward = () => getEntryIndex(deps.history.location.state) < lastEntryIndex;

    return {
        getLocation: () => {
            const { location } = deps.history;

            return ensureRouterPath({ ...location, pathname: stripPrefixedURL(location.pathname) });
        },
        navigate: (to, state) => {
            const entryIndex = getEntryIndex(deps.history.location.state) + 1;
            lastEntryIndex = entryIndex;

            deps.history.push(
                { ...to, pathname: to.pathname ? getPrefixedURL(to.pathname) : undefined },
                { ...state, ...SUITE_ENTRY_STATE, entryIndex },
            );
        },
        // The entry keeps its origin: one opened from outside Suite still has no Suite page behind it.
        replace: (to, state) => {
            const currentState = deps.history.location.state;

            deps.history.replace(
                { ...to, pathname: to.pathname ? getPrefixedURL(to.pathname) : undefined },
                isSuiteEntry(currentState)
                    ? { ...state, ...SUITE_ENTRY_STATE, entryIndex: getEntryIndex(currentState) }
                    : state,
            );
        },
        back: () => {
            if (!canGoBack()) {
                return false;
            }

            deps.history.back();

            return true;
        },
        forward: () => {
            if (!canGoForward()) {
                return false;
            }

            deps.history.forward();

            return true;
        },
        canGoBack,
        canGoForward,
        listen: listener =>
            deps.history.listen(({ location, action }) =>
                listener({ location: ensureRouterPath(location), action }),
            ),
    };
};
