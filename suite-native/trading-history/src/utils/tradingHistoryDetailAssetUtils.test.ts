import type { CryptoId } from 'invity-api';

import { type TokenAddress } from '@suite-common/tokens';
import { type TradingAssetOption } from '@suite-common/trading';

import { getTradingHistoryDetailCryptoAsset } from './tradingHistoryDetailAssetUtils';

const nativeAssetOption = {
    id: 'ethereum' as CryptoId,
    isNativeToken: true,
    contractAddress: null,
    networkName: 'Ethereum',
    networkSymbol: 'eth',
} as TradingAssetOption;

const tokenAssetOption = {
    id: 'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId,
    isNativeToken: false,
    contractAddress: '0xdac17f958d2ee523a2206206994597c13d831ec7' as TokenAddress,
    networkName: 'Ethereum',
    networkSymbol: 'eth',
} as TradingAssetOption;

describe('getTradingHistoryDetailCryptoAsset', () => {
    it('should omit the contract address of a native token', () => {
        expect(
            getTradingHistoryDetailCryptoAsset({
                accountLabel: 'My account',
                amount: '1.5',
                createAssetOptionFromCryptoId: () => nativeAssetOption,
                cryptoId: nativeAssetOption.id,
            }),
        ).toEqual({
            type: 'crypto',
            accountLabel: 'My account',
            amount: '1.5',
            contractAddress: undefined,
            cryptoId: nativeAssetOption.id,
            networkSymbol: 'eth',
        });
    });

    it('should keep the contract address of a token', () => {
        expect(
            getTradingHistoryDetailCryptoAsset({
                accountLabel: 'My account',
                amount: '10',
                createAssetOptionFromCryptoId: () => tokenAssetOption,
                cryptoId: tokenAssetOption.id,
            }),
        ).toMatchObject({
            contractAddress: '0xdac17f958d2ee523a2206206994597c13d831ec7',
            cryptoId: tokenAssetOption.id,
        });
    });

    it('should fall back to the network name without an account label', () => {
        expect(
            getTradingHistoryDetailCryptoAsset({
                amount: '1',
                createAssetOptionFromCryptoId: () => nativeAssetOption,
                cryptoId: nativeAssetOption.id,
            }),
        ).toMatchObject({ accountLabel: 'Ethereum' });
    });
});
