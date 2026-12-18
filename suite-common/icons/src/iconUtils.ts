import { getNetworkOptional } from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const getNativeAssetIconSymbol = (networkSymbol: NetworkSymbol): NetworkSymbol =>
    getNetworkOptional(networkSymbol)?.settlementLayer ?? networkSymbol;
