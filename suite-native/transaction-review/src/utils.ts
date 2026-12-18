import { getNetworkType, isNetworkWithTokens } from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';

// Cardano totalSpent is denominated in lovelace and includes the fee, even for token transfers.
export const isNonCardanoNetworkWithTokens = (symbol: NetworkSymbol) =>
    isNetworkWithTokens(symbol) && getNetworkType(symbol) !== 'cardano';
