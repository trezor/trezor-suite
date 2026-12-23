import { type modalAppParams, routes } from '@suite/router-config';
import { type AccountType } from '@suite-common/wallet-config';
import { type WalletParams as CommonWalletParams } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type ArrayElement } from '@trezor/type-utils';

import { type Route, type Routes } from './route';
import {
    type AssetParams,
    type DashboardParams,
    type EarnParams,
    type MultichainAccountParams,
    type StakingParams,
} from './routerParams';

export type SettingsBackRoute = {
    name: Route['name'];
    params?: RouteParams;
};

type AppParamsTypes = {
    symbol: NetworkSymbol;
    accountIndex: number;
    accountType: NonNullable<AccountType>;
    cancelable: boolean;
    vaultAddress?: string;
    productId?: string;
    contractAddress?: string;
    accountNumber: number;
};

type ExtractType<T extends keyof AppParamsTypes> = {
    [P in T]: AppParamsTypes[P];
};

export type ModalAppParams = {
    [key in (typeof modalAppParams)[number]]: string | boolean | undefined;
};

type AllRouteParams = CommonWalletParams &
    EarnParams &
    StakingParams &
    ModalAppParams &
    DashboardParams &
    AssetParams &
    MultichainAccountParams;

export type RouteParams = {
    [K in keyof AllRouteParams]?: AllRouteParams[K];
};

type AppWithParams<T extends { [key: string]: any }> = {
    [K in keyof T]: {
        app: T[K]['app'];
        route: Route;
        params: ExtractType<ArrayElement<T[K]['params']>> | undefined;
    };
};

export type RouterAppWithParams =
    | ArrayElement<AppWithParams<Routes>>
    | {
          app: 'unknown';
          params: undefined;
          route: undefined;
      };

export const suiteRoutes = [...routes] as Route[];
