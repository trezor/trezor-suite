import { legacyRoutePatterns, stakingRouteProducts } from '@suite/router-config';
import { type StakingProductId, parseStakingProductId } from '@suite-common/earn-staking-common';
import { type WalletParams as CommonWalletParams } from '@suite-common/wallet-types';

import { type Route } from './route';
import {
    type AssetParams,
    type DashboardParams,
    decodeEarnVaultAddress,
    parseAssetParams,
    parseDashboardParams,
    parseEarnParams,
    validateAccountRouteParams,
} from './routerParams';
import {
    type ModalAppParams,
    type RouteParams,
    type RouterAppWithParams,
    suiteRoutes,
} from './routes';

export type PathString = `/${string}`; // in format `/alpha/beta/gamma`
type SearchString = '' | `?${string}`; // in format `?alpha=beta&gamma=delta`
type HashString = '' | `#${string}`; // in format `#/alpha/beta/gamma`

// NOTE: this is basically a bit stricter Path from history package (file://./../../../node_modules/history/index.d.ts),
// but it is satisfied by window.location as well
export type RouterPath = {
    pathname: PathString;
    search: SearchString;
    hash: HashString;
};

// Prefix a url with ASSET_PREFIX (eg. name of the branch in CI)
// Useful with next.js Router.push() that accepts `as` prop as second arg
export const getPrefixedURL = (url: string) => {
    // do not use object destructuring https://github.com/webpack/webpack/issues/5392
    const prefix = process.env.ASSET_PREFIX;
    if (prefix && !url.startsWith(prefix)) return prefix + url;

    return url;
};

export const stripPrefixedURL = (url: string) => {
    // do not use object destructuring https://github.com/webpack/webpack/issues/5392
    const prefix = process.env.ASSET_PREFIX;
    if (typeof prefix === 'string' && url.startsWith(prefix)) {
        url = url.slice(prefix.length);
    }

    return url;
};

// https://github.com/remix-run/history/blob/main/docs/api-reference.md#locationpathname
const ensurePathString = (s: string = ''): PathString =>
    (s.startsWith('/') ? s : `/${s}`) as PathString;

// https://github.com/remix-run/history/blob/main/docs/api-reference.md#locationsearch
const ensureSearchString = (s: string = ''): SearchString =>
    (!s || s.startsWith('?') ? s : `?${s}`) as SearchString;

// https://github.com/remix-run/history/blob/main/docs/api-reference.md#locationhash
const ensureHashString = (s: string = ''): HashString =>
    (!s || s.startsWith('#') ? s : `#${s}`) as HashString;

export const ensureRouterPath = (path: {
    pathname?: string;
    search?: string;
    hash?: string;
}): RouterPath => ({
    pathname: ensurePathString(path.pathname),
    search: ensureSearchString(path.search),
    hash: ensureHashString(path.hash),
});

export type RouterPathOptional = {
    pathname: RouterPath['pathname'];
    search?: RouterPath['search'];
    hash?: RouterPath['hash'];
};

export const isEqualLocation = (loc1: RouterPathOptional, loc2: RouterPathOptional) =>
    loc1.pathname === loc2.pathname &&
    (loc1.search ?? '') === (loc2.search ?? '') &&
    (loc1.hash ?? '') === (loc2.hash ?? '');

export const findRoute = (pathname: PathString): Route | undefined => {
    const clean = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
    const pattern = legacyRoutePatterns.get(clean) ?? clean;

    return suiteRoutes.find(route => route.pattern === pattern);
};

const parseHash = (hash: HashString) => hash.replace(/^#/, '').split('/').filter(Boolean);

const validateWalletParams = (hash: HashString): CommonWalletParams => {
    const [symbol, index, rawAccountType] = parseHash(hash);

    return validateAccountRouteParams({
        symbol,
        index,
        rawAccountType,
    });
};

const accountScopedEarnYieldRoutes: Route['name'][] = [
    'earn-yield-claim',
    'earn-yield-unwrap',
    'earn-yield-wrap',
];

const validateEarnYieldParams = (route: Route, hash: HashString) => {
    const [symbol, index, rawAccountType, rawVaultAddress] = parseHash(hash);

    const accountRouteParams = validateAccountRouteParams({
        symbol,
        index,
        rawAccountType,
    });

    if (!accountRouteParams) {
        return;
    }

    if (accountScopedEarnYieldRoutes.includes(route.name)) {
        return accountRouteParams;
    }

    const vaultAddress = decodeEarnVaultAddress(rawVaultAddress);

    if (!vaultAddress) {
        return;
    }

    return parseEarnParams({
        ...accountRouteParams,
        vaultAddress,
    });
};

export const getStakingRouteNetwork = (route: Route) =>
    route.stakingProductId && parseStakingProductId(route.stakingProductId)?.networkSymbol;

export const getStakingRouteAction = (
    route: Route | undefined,
    product: keyof typeof stakingRouteProducts,
) =>
    route?.stakingProductId === stakingRouteProducts[product].id ? route.stakingAction : undefined;

const stakingDashboardRoutes = new Map<string, Route['name']>(
    suiteRoutes
        .filter(route => route.app === 'earn-staking' && route.stakingAction === undefined)
        .map(route => [route.stakingProductId, route.name]),
);

export const getStakingDashboardRouteName = (productId: StakingProductId | null) =>
    (productId && stakingDashboardRoutes.get(productId)) ?? 'wallet-staking';

const validateEarnStakingParams = (route: Route, hash: HashString) => {
    const [symbol, index, rawAccountType] = parseHash(hash);
    if (!index || !/^\d+$/.test(index) || symbol !== getStakingRouteNetwork(route)) return;

    const accountParams = validateAccountRouteParams({ symbol, index, rawAccountType });

    return accountParams && Number.isSafeInteger(accountParams.accountIndex)
        ? accountParams
        : undefined;
};

const parseParamValue = <T>(value: string, defaultValue?: T) => {
    if (value === 'true') return true;
    if (value === 'false') return false;

    return value ?? defaultValue;
};

const modalAppParamsDefaultValues: ModalAppParams = {
    cancelable: true,
    variant: undefined,
};

const validateModalAppParams = (hash: HashString, params?: Route['params']): ModalAppParams => {
    const splitted = parseHash(hash);
    if (!splitted || splitted.length === 0) return modalAppParamsDefaultValues;

    return {
        ...modalAppParamsDefaultValues,
        ...Object.fromEntries(
            params?.map((param, index) => [
                param,
                parseParamValue(
                    splitted[index] ?? '',
                    modalAppParamsDefaultValues[param as keyof ModalAppParams],
                ),
            ]) ?? [],
        ),
    };
};

const validateDashboardParams = (hash: HashString): DashboardParams | undefined => {
    const [modal, networkSymbol] = parseHash(hash);

    if (modal === undefined) {
        return undefined;
    }

    const params = parseDashboardParams({ modal, networkSymbol });

    if (params && networkSymbol === undefined) {
        return {
            modal: params?.modal,
        };
    }

    return params;
};

const validateAssetParams = (hash: HashString): AssetParams | undefined => {
    const [symbol, contractAddress] = parseHash(hash);

    return parseAssetParams({ symbol, contractAddress });
};

const getAppParams = (route: Route, hash: HashString = '') => {
    switch (route.app) {
        case 'dashboard':
            return route.name === 'suite-asset'
                ? validateAssetParams(hash)
                : validateDashboardParams(hash);
        case 'earn':
            return undefined;
        case 'earn-yield':
            return validateEarnYieldParams(route, hash);
        case 'earn-staking':
            return validateEarnStakingParams(route, hash);
        case 'wallet':
            return validateWalletParams(hash);
        default:
            return route.params ? validateModalAppParams(hash, route.params) : undefined;
    }
};

export const getAppWithParams = (path: { pathname: PathString; hash?: HashString }) => {
    const route = findRoute(path.pathname);
    const app = route?.app ?? 'unknown';
    const params = route && getAppParams(route, path.hash);

    return { app, params, route } as RouterAppWithParams;
};

export const resolveEffectiveBackgroundRouteName = (
    route: Route | undefined,
    location: { pathname: PathString; hash?: HashString },
) => {
    if (route?.isForegroundApp) {
        return getAppWithParams(location).route?.name ?? route?.name;
    }

    return route?.name;
};

export type WalletParams = CommonWalletParams;

export const getRoute = (name: Route['name']): Route | undefined =>
    suiteRoutes.find(r => r.name === name);

export const isTradingRoute = (routeName: Route['name'] | undefined): boolean =>
    routeName?.startsWith('wallet-trading') === true;

export const getRouteHash = (route?: Route, params?: RouteParams) =>
    ensureHashString(
        params &&
            route?.params &&
            [
                '',
                ...route.params
                    .filter(p => Object.prototype.hasOwnProperty.call(params, p))
                    .map(p => params[p]),
            ].join('/'),
    );
