import { type TokenAddress } from '@suite-common/tokens';
import { type TokenInfo } from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { returnStableArrayIfEmpty } from '@trezor/redux-utils';

import type {
    CoinDefinitionsDataRootState,
    TokenDefinitionsRootState,
    TokenDefinitionsState,
} from './tokenDefinitionsTypes';
import { isTokenDefinitionKnown } from './tokenDefinitionsUtils';

export const selectTokenDefinitions = (state: TokenDefinitionsRootState) => state.tokenDefinitions;

export const getSimpleCoinDefinitionsByNetwork = (
    state: TokenDefinitionsState,
    symbol: NetworkSymbol,
) => state[symbol]?.coin?.data;

export const selectNetworkTokenDefinitions = (
    state: TokenDefinitionsRootState,
    symbol: NetworkSymbol,
) => state.tokenDefinitions?.[symbol];

export const selectCoinDefinitions = (state: TokenDefinitionsRootState, symbol: NetworkSymbol) =>
    state.tokenDefinitions?.[symbol]?.coin;

export const selectAreCoinDefinitionsLoaded = (
    state: TokenDefinitionsRootState,
    symbol: NetworkSymbol,
) => selectCoinDefinitions(state, symbol)?.data !== undefined;

export const selectNftDefinitions = (state: TokenDefinitionsRootState, symbol: NetworkSymbol) =>
    state.tokenDefinitions?.[symbol]?.nft;

export const selectCoinDefinition = (
    state: CoinDefinitionsDataRootState,
    symbol: NetworkSymbol,
    contractAddress: TokenAddress,
) => {
    const coinDefinitions = state.tokenDefinitions?.[symbol]?.coin?.data;
    const isKnown = isTokenDefinitionKnown(coinDefinitions, symbol, contractAddress);

    return isKnown;
};

export const selectIsSpecificCoinDefinitionKnown = (
    state: CoinDefinitionsDataRootState,
    symbol: NetworkSymbol,
    contractAddress?: TokenAddress,
) => !!contractAddress && !!selectCoinDefinition(state, symbol, contractAddress);

export const selectFilterKnownTokens = (
    state: TokenDefinitionsRootState,
    symbol: NetworkSymbol,
    tokens: TokenInfo[],
) =>
    returnStableArrayIfEmpty(
        tokens.filter(token => selectCoinDefinition(state, symbol, token.contract as TokenAddress)),
    );
