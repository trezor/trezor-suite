import { type PayloadAction, type Reducer, createAction, createSlice } from '@reduxjs/toolkit';

import { type ModalRootState, selectHasActiveModal } from '@suite/modal';
import { lruMemoize } from '@trezor/redux-utils';

import { type AnchorType } from './anchors';
import { type RouterPath, type RouterPathOptional } from './router';
import { type RouterAppWithParams, type SettingsBackRoute } from './routes';

const ACCOUNT_TABS = [
    'wallet-index',
    'wallet-details',
    'wallet-coinjoin',
    // Debug only: trading form embed preview
    'wallet-trade',
    'wallet-tokens',
    'wallet-nfts',
    'wallet-nfts-hidden',
    'wallet-tokens-hidden',
    'wallet-tokens-inactive',
    'wallet-tokens-defi',
];

const ROUTER_PREFIX = 'router';

export type RouterState = RouterPath & {
    loaded: boolean;
    // A foreground app is open: only `gotoThunk` and `closeModalAppThunk` may leave it.
    locked: boolean;
    settingsBackRoute: SettingsBackRoute; // TODO: Probably not needed with the new router
    anchor?: AnchorType;
} & RouterAppWithParams;

export type RouterRootState = {
    router: RouterState;
};

export type LocationChangePayload = RouterPathOptional & {
    anchor?: AnchorType;
    settingsBackRoute?: SettingsBackRoute;
} & RouterAppWithParams;

// This action is meant only as an event. Actually no state changes here, it's used as an event and middlewares react to it throughout suite packages.
export const routerAppChanged = createAction(
    '@router/appChanged',
    (payload: RouterAppWithParams['app']) => ({
        payload,
    }),
);

const initialState: RouterState = {
    loaded: false,
    locked: false,
    pathname: '/',
    hash: '',
    search: '',
    app: 'unknown',
    route: undefined,
    params: undefined,
    settingsBackRoute: {
        name: 'suite-index',
    },
};

const routerSlice = createSlice({
    name: ROUTER_PREFIX,
    // Load-bearing un-narrowing: TS narrows the const's declared union by its initializer
    // (the `app: 'unknown'` variant), so createSlice would infer that narrowed State; the
    // assertion restores the full RouterState. The lint rule mis-reports it as a no-op.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
    initialState: initialState as RouterState,
    reducers: {
        routerLocationChange: (
            state: RouterState,
            action: PayloadAction<LocationChangePayload>,
        ) => {
            state.loaded = true;
            Object.assign(state, action.payload);
        },
        anchorChange: (state: RouterState, action: PayloadAction<AnchorType | undefined>) => {
            state.anchor = action.payload;
        },
        lockRouter: (state: RouterState, action: PayloadAction<boolean>) => {
            state.locked = action.payload;
        },
    },
});

// [typescript-performance]: Keep this explicit type to prevent TypeScript from expanding the
// inferred type in the emitted declaration.
export const routerReducer: Reducer<RouterState> = routerSlice.reducer;
export const { routerLocationChange, anchorChange, lockRouter } = routerSlice.actions;

export const selectRouter = (state: RouterRootState) => state.router;
export const selectRouterLoaded = (state: RouterRootState) => state.router.loaded;
export const selectIsRouterLocked = (state: RouterRootState) => state.router.locked;
export const selectRouterHash = (state: RouterRootState) => state.router.hash;
export const selectRouterAnchor = (state: RouterRootState) => state.router.anchor;
export const selectRoute = (state: RouterRootState): RouterState['route'] => state.router.route;
export const selectRouterParams = (state: RouterRootState) => state.router.params;
export const selectRouteName = (state: RouterRootState) => state.router.route?.name;
export const selectSettingsBackRoute = (state: RouterRootState) => state.router.settingsBackRoute;

export const selectIsOnboardingSettings = (state: RouterRootState) =>
    state.router.app === 'settings' && state.router.settingsBackRoute.name === 'onboarding-index';
export const selectRouterUrl = (state: RouterRootState) =>
    `${state.router.pathname}${state.router.search}${state.router.hash}`;
// Only the current search is read, so one cached instance is enough.
const toURLSearchParams = lruMemoize((search: string) => new URLSearchParams(search));

export const selectURLSearchParams = (state: RouterRootState): URLSearchParams | null =>
    state.router.search ? toURLSearchParams(state.router.search) : null;

// A string compares by value; any two `URLSearchParams` look equal to `shallowEqual`.
export const selectURLSearchParamByName = (state: RouterRootState, name: string): string | null =>
    selectURLSearchParams(state)?.get(name) ?? null;

export const isAccountTabRoute = (routeName: string | undefined): boolean =>
    routeName !== undefined && ACCOUNT_TABS.includes(routeName);

export const selectIsAccountTabPage = (state: RouterRootState) =>
    isAccountTabRoute(selectRouteName(state));

export const selectRouterApp = (state: RouterRootState) => state.router.app;
export const selectHasRoute = (state: RouterRootState) => selectRoute(state) !== undefined;
export const selectIsForegroundApp = (state: RouterRootState) =>
    selectRoute(state)?.isForegroundApp === true;
export const selectIsFullscreenApp = (state: RouterRootState) =>
    selectRoute(state)?.isFullscreenApp === true;
export const selectForegroundAppParams = (state: RouterRootState) =>
    selectRoute(state)?.isForegroundApp === true ? selectRouterParams(state) : undefined;

export const selectCanNavigate = (state: RouterRootState & ModalRootState) =>
    !selectIsRouterLocked(state) && !selectHasActiveModal(state);

/**
 * Under normal circumstances, after device is disconnected we want suite to select another existing device (either remembered or physically connected)
 * This is not the case in firmware update and onboarding; In this case we simply wan't suite.device to be empty until user reconnects a device again
 */
export const selectCanSwitchDevice = (state: RouterRootState) =>
    !(
        [
            'onboarding',
            'firmware',
            'firmware-type',
            'firmware-custom',
        ] satisfies RouterAppWithParams['app'][]
    ).some(app => app === state.router.app);

export type RouterAction =
    | {
          type: typeof routerLocationChange.type;
          payload: RouterPathOptional & {
              anchor?: AnchorType;
              settingsBackRoute?: SettingsBackRoute;
          } & RouterAppWithParams;
      }
    | {
          type: typeof anchorChange.type;
          payload: AnchorType | undefined;
      }
    | ReturnType<typeof routerAppChanged>;
