import type { NetworkSymbol } from '@trezor/network-module-types';

export type IsSupportedNetwork = (symbol: string) => symbol is NetworkSymbol;

export type IsSupportedNetworkDep = { isSupportedNetwork: IsSupportedNetwork };
