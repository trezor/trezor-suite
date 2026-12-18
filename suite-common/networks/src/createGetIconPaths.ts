import type { NetworkIconPaths } from '@trezor/network-assets-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

import type { NetworkModuleRepositoryDep } from './NetworkModuleRepository';

export type GetIconPathsDeps = NetworkModuleRepositoryDep;

export type GetIconPaths = (symbol: NetworkSymbol) => NetworkIconPaths;

export type GetIconPathsDep = { getIconPaths: GetIconPaths };

export const createGetIconPaths =
    (deps: GetIconPathsDeps): GetIconPaths =>
    symbol =>
        deps.networkModuleRepository.get(symbol).icon.getIconPaths(symbol);
