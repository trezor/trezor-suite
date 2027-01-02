// The hash of these routes doesn't hold route params, so it isn't reported.
// The router also matches a route with a trailing slash.
const HASH_WITHOUT_ROUTE_PARAMS = /(\/(?:coinmarket-redirect|connect-popup)\/?)#.*$/s;

// Reports only the page path and its route params.
// Hides coinjoin account usage by reporting its routes as taproot ones.
export const redactRouterUrl = (url: string) =>
    url
        .replace(/\?[^#]*/, '')
        .replace(HASH_WITHOUT_ROUTE_PARAMS, '$1')
        .replace(/coinjoin/g, 'taproot');
