import type { NetworkSymbol } from '@trezor/network-module-types';

/** The URL of the backend the app syncs a network's accounts from; none while it is not connected. */
export type GetBlockchainUrl = (symbol: NetworkSymbol) => string | undefined;

export type GetBlockchainUrlDep = {
    getBlockchainUrl: GetBlockchainUrl;
};
