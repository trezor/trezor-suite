import { type Explorer } from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type ExplorerItem, type ExplorerState } from './explorerReducer';

const DEFAULT_EXPLORER_ITEM: ExplorerItem = {
    default: { base: '', tx: '', address: '' },
};

export const selectNetworkExplorers = (state: ExplorerState, symbol: NetworkSymbol): ExplorerItem =>
    state.wallet.explorer[symbol] ?? DEFAULT_EXPLORER_ITEM;

export const selectNetworkExplorerType = (state: ExplorerState, symbol: NetworkSymbol) =>
    state.wallet.explorer[symbol]?.custom ? 'custom' : 'default';

export const selectExplorer = (
    state: ExplorerState,
    symbol?: NetworkSymbol,
): Explorer | undefined => {
    if (!symbol) {
        return undefined;
    }

    const config = state.wallet.explorer[symbol];

    return config?.custom ?? config?.default;
};
