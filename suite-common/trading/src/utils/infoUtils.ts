import {
    type CoinInfo,
    type Coins,
    type CryptoId,
    type Platforms,
    type PlatformsInfo,
} from 'invity-api';

import { type TokenMetadata, type TokenMetadataSource } from '@suite-common/token';
import { toTokenAddress } from '@suite-common/tokens';
import { isNetworkSymbol } from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';

import {
    cryptoIdToNetwork,
    cryptoIdToNetworkAndContractAddress,
    parseCryptoId,
    testnetToProdCryptoId,
} from '../utils';

export const getTradingCoinInfoByCryptoId = (
    coins: Coins,
    cryptoId: CryptoId,
): CoinInfo | undefined => {
    if (coins[cryptoId]) {
        return coins[cryptoId];
    }

    const lowerCryptoId = cryptoId.toLowerCase();
    const matchingKey = Object.keys(coins).find(key => key.toLowerCase() === lowerCryptoId);

    return matchingKey ? coins[matchingKey] : undefined;
};

export const getTradingCoinSymbolByCryptoId = (
    coins: Coins,
    cryptoId: CryptoId,
): string | undefined => getTradingCoinInfoByCryptoId(coins, cryptoId)?.symbol.toUpperCase();

export const getTradingPlatformsInfoByCryptoId = (
    platforms: Platforms,
    cryptoId: CryptoId,
): PlatformsInfo | undefined => platforms[cryptoId];

export const getTradingNativeCoinSymbolByCryptoId = (
    platforms: Platforms,
    coins: Coins,
    cryptoId: CryptoId,
): string | undefined => {
    const { networkId } = parseCryptoId(cryptoId);

    return (
        getTradingPlatformsInfoByCryptoId(platforms, networkId)?.nativeCoinSymbol ??
        getTradingCoinInfoByCryptoId(coins, networkId)?.symbol
    );
};

export const getTradingSymbolAndContractAddressByCryptoId = (
    coins: Coins | undefined,
    cryptoId: CryptoId | undefined,
): { coinSymbol: string | undefined; contractAddress: string | undefined } => {
    if (!cryptoId) {
        return { coinSymbol: undefined, contractAddress: undefined };
    }

    return {
        coinSymbol: getTradingCoinInfoByCryptoId(coins ?? {}, cryptoId)?.symbol.toUpperCase(),
        contractAddress: parseCryptoId(cryptoId).contractAddress,
    };
};

type GetTradingCatalogSupportedCryptoIdsParams = {
    catalogCryptoIds: Iterable<CryptoId> | undefined;
    coins: Coins | undefined;
    platforms: Platforms | undefined;
    supportedNetworkSymbols: readonly NetworkSymbol[];
};

export const getTradingCatalogSupportedCryptoIds = ({
    catalogCryptoIds,
    coins,
    platforms,
    supportedNetworkSymbols,
}: GetTradingCatalogSupportedCryptoIdsParams): CryptoId[] => {
    if (!catalogCryptoIds || !coins || !platforms) {
        return [];
    }

    const catalogCryptoIdSet = new Set<string>(catalogCryptoIds);
    const supportedNetworkSymbolSet = new Set(supportedNetworkSymbols);

    return Object.keys(coins)
        .filter((cryptoId): cryptoId is CryptoId => catalogCryptoIdSet.has(cryptoId))
        .filter(cryptoId => cryptoIdToNetwork(cryptoId))
        .filter(cryptoId => {
            const prodCryptoId = testnetToProdCryptoId(cryptoId);
            const nativeCoinSymbol =
                cryptoIdToNetwork(prodCryptoId)?.symbol ??
                getTradingNativeCoinSymbolByCryptoId(platforms, coins, prodCryptoId);

            return (
                nativeCoinSymbol !== undefined &&
                isNetworkSymbol(nativeCoinSymbol) &&
                supportedNetworkSymbolSet.has(nativeCoinSymbol)
            );
        });
};

export const getTradingTokenMetadataSources = (coins: Coins): TokenMetadataSource[] => {
    const tokensByNetwork = new Map<NetworkSymbol, TokenMetadata[]>();

    for (const [cryptoId, coin] of Object.entries(coins)) {
        const { network, contractAddress } = cryptoIdToNetworkAndContractAddress(
            cryptoId as CryptoId,
        );
        if (!network || !contractAddress) continue;

        const tokens = tokensByNetwork.get(network.symbol) ?? [];
        tokens.push({
            contract: toTokenAddress(contractAddress),
            name: coin.name,
            symbol: coin.symbol.toUpperCase(),
        });
        tokensByNetwork.set(network.symbol, tokens);
    }

    return Array.from(tokensByNetwork, ([networkSymbol, tokens]) => ({
        networkSymbol,
        tokens,
    }));
};
