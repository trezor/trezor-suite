import { useCallback } from 'react';

import { type Coins, type CryptoId, type Platforms } from 'invity-api';

import { useTradingInfoCatalogQuery } from '../queries/catalogs/useTradingInfoCatalogQuery';
import {
    getTradingCoinInfoByCryptoId,
    getTradingCoinSymbolByCryptoId,
    getTradingNativeCoinSymbolByCryptoId,
    getTradingPlatformsInfoByCryptoId,
    getTradingSymbolAndContractAddressByCryptoId,
} from '../utils/infoUtils';

const EMPTY_COINS: Coins = {};
const EMPTY_PLATFORMS: Platforms = {};

export function useTradingUtils() {
    const { data: infoCatalog } = useTradingInfoCatalogQuery();
    const coins = infoCatalog?.coins ?? EMPTY_COINS;
    const platforms = infoCatalog?.platforms ?? EMPTY_PLATFORMS;

    const cryptoIdToPlatformName = useCallback(
        (cryptoId: CryptoId) => getTradingPlatformsInfoByCryptoId(platforms, cryptoId)?.name,
        [platforms],
    );

    const cryptoIdToCoinName = useCallback(
        (cryptoId: CryptoId) => getTradingCoinInfoByCryptoId(coins, cryptoId)?.name,
        [coins],
    );

    const cryptoIdToNativeCoinSymbol = useCallback(
        (cryptoId: CryptoId) => getTradingNativeCoinSymbolByCryptoId(platforms, coins, cryptoId),
        [platforms, coins],
    );

    const cryptoIdToCoinSymbol = useCallback(
        (cryptoId: CryptoId) => getTradingCoinSymbolByCryptoId(coins, cryptoId),
        [coins],
    );

    const cryptoIdToSymbolAndContractAddress = useCallback(
        (cryptoId: CryptoId | undefined) =>
            getTradingSymbolAndContractAddressByCryptoId(coins, cryptoId),
        [coins],
    );

    return {
        cryptoIdToPlatformName,
        cryptoIdToCoinName,
        cryptoIdToNativeCoinSymbol,
        cryptoIdToCoinSymbol,
        cryptoIdToSymbolAndContractAddress,
    } as const;
}
