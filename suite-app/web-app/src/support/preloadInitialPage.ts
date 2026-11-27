import { type PathString, findRoute, resolvePageName } from '@suite/router';

import { webPages } from './webComponents';

/** Fetches the chunk of the page the URL opens while the app boots, not after boot ends. */
export const preloadInitialPage = (location: { pathname: PathString }) => {
    const route = findRoute(location.pathname);
    // An unknown URL shows the error page, not a lazy page.
    if (!route) return;

    webPages[resolvePageName(route.name)].preload();
};
