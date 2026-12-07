import { type LegacyNetworkSymbol } from '@suite-common/legacy-network-config';
import { type Explorer } from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type ExplorerItem, type ExplorerState } from './explorerReducer';

export const selectNetworkExplorers = (state: ExplorerState, symbol: NetworkSymbol): ExplorerItem =>
    state.wallet.explorer[symbol as LegacyNetworkSymbol];

export const selectNetworkExplorerType = (state: ExplorerState, symbol: NetworkSymbol) =>
    state.wallet.explorer[symbol as LegacyNetworkSymbol].custom ? 'custom' : 'default';

export const selectExplorer = (
    state: ExplorerState,
    symbol?: NetworkSymbol,
): Explorer | undefined => {
    if (!symbol) {
        return undefined;
    }

    const config = state.wallet.explorer[symbol as LegacyNetworkSymbol];

    return config.custom ?? config.default;
};
