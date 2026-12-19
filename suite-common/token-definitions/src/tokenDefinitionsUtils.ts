import { getCoingeckoId, getNetworkFeatures, getNetworkType } from '@suite-common/wallet-config';
import { getContractAddressForNetworkSymbol } from '@suite-common/wallet-utils';
import { parseAsset } from '@trezor/blockchain-link-utils/src/blockfrost';
import { type TokenInfo } from '@trezor/connect';
import { isCodesignBuild } from '@trezor/env-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { isSafeObjectKey } from '@trezor/utils';

import {
    TOKEN_DEFINITIONS_PREFIX_URL,
    TOKEN_DEFINITIONS_SUFFIX_URL,
} from './tokenDefinitionsConstants';
import {
    DefinitionType,
    type SimpleTokenStructure,
    type TokenDefinitionsState,
    type TokenManagementAction,
    type TokenManagementStorage,
    type TokenStructureType,
} from './tokenDefinitionsTypes';

// Token definition using incorrectly policyId as key.
const getTokenDefinitionKey = (symbol: NetworkSymbol, contractAddress: string) =>
    getNetworkType(symbol) === 'cardano'
        ? parseAsset(contractAddress).policyId.toLowerCase()
        : getContractAddressForNetworkSymbol(symbol, contractAddress);

// Using Set greatly improves performance of this function because of O(1) complexity instead of O(n) for Array.includes
const tokenDefinitionsMap = new WeakMap<SimpleTokenStructure, Set<string>>();
export const isTokenDefinitionKnown = (
    tokenDefinitions: SimpleTokenStructure | undefined,
    symbol: NetworkSymbol,
    contractAddress: string,
) => {
    if (!tokenDefinitions) return false;

    if (!tokenDefinitionsMap.has(tokenDefinitions)) {
        tokenDefinitionsMap.set(tokenDefinitions, new Set(tokenDefinitions));
    }

    const tokenDefinitionKey = getTokenDefinitionKey(symbol, contractAddress);

    return tokenDefinitionsMap.get(tokenDefinitions)?.has(tokenDefinitionKey);
};

export const filterKnownTokens = (
    tokenDefinitions: SimpleTokenStructure | undefined,
    symbol: NetworkSymbol,
    tokens: TokenInfo[],
) => tokens.filter(token => isTokenDefinitionKnown(tokenDefinitions, symbol, token.contract));

export const normalizeTokenContract = (symbol: NetworkSymbol, contract: string) =>
    getNetworkType(symbol) === 'ethereum'
        ? getContractAddressForNetworkSymbol(symbol, contract)
        : contract;

export const getSupportedDefinitionTypes = (symbol: NetworkSymbol) => {
    const isCoinDefinitionsEnabled = getNetworkFeatures(symbol).includes('coin-definitions');
    const isNftDefinitionsEnabled = getNetworkFeatures(symbol).includes('nft-definitions');

    return [
        ...(isCoinDefinitionsEnabled ? [DefinitionType.COIN] : []),
        ...(isNftDefinitionsEnabled ? [DefinitionType.NFT] : []),
    ];
};

type TokenDefinitionsParameters = [NetworkSymbol, DefinitionType, TokenManagementAction];

const getSafeDefinitionParameters = (
    definitionKey: string,
): TokenDefinitionsParameters | undefined => {
    const safeDefinitions = definitionKey.split('-').filter(isSafeObjectKey);

    if (safeDefinitions.length !== 3) return undefined;

    return [
        safeDefinitions[0],
        safeDefinitions[1],
        safeDefinitions[2],
    ] as TokenDefinitionsParameters;
};

export const buildTokenDefinitionsFromStorage = (
    storageTokenDefinitions: TokenManagementStorage[],
): TokenDefinitionsState => {
    const tokenDefinitions: TokenDefinitionsState = {};

    for (const definition of storageTokenDefinitions) {
        const definitionParameters = getSafeDefinitionParameters(definition.key);

        if (!definitionParameters) continue;

        const [symbol, type, action] = definitionParameters;

        const networkTokenDefinition = tokenDefinitions[symbol];

        if (!networkTokenDefinition) {
            tokenDefinitions[symbol] = {
                coin: { error: false, data: undefined, isLoading: false, hide: [], show: [] },
                nft: { error: false, data: undefined, isLoading: false, hide: [], show: [] },
            };
        }

        const networkTokenDefinitionType = tokenDefinitions[symbol]?.[type];

        if (networkTokenDefinitionType) {
            networkTokenDefinitionType[action] = definition.value;
        }
    }

    return tokenDefinitions;
};

/** `undefined` for a network without a CoinGecko asset id, which has no definitions. */
export const getTokenDefinitionsUrl = (
    symbol: NetworkSymbol,
    type: DefinitionType,
    structure: TokenStructureType,
) => {
    const coingeckoId = getCoingeckoId(symbol);

    if (!coingeckoId) {
        return undefined;
    }

    const env = isCodesignBuild() ? 'stable' : 'develop';

    return `${TOKEN_DEFINITIONS_PREFIX_URL}/${env}/${coingeckoId}.${structure}.${type}.${TOKEN_DEFINITIONS_SUFFIX_URL}`;
};

export const fetchTokenDefinitions = async (
    symbol: NetworkSymbol,
    type: DefinitionType,
    structure: TokenStructureType,
) => {
    const url = getTokenDefinitionsUrl(symbol, type, structure);

    if (!url) {
        throw Error('Cannot fetch token definitions for network without CoinGecko asset id!');
    }

    const response = await fetch(url);

    if (!response.ok) {
        throw Error(response.statusText);
    }

    const data = await response.json();

    return data;
};
