import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    getStakingAssetSymbol,
    StakingAssetSymbol,
    StakingProductAsset,
} from './stakingProductAsset';

const token = {
    kind: 'token',
    symbol: StakingAssetSymbol.orThrow('pol'),
    contract: '0x455e53cbb86018ac2b8092fdcd39d8444affc3f6',
} as const;

describe('StakingProductAsset', () => {
    it('parses a native asset', () => {
        expect(StakingProductAsset.orThrow({ kind: 'native' })).toEqual({ kind: 'native' });
    });

    it('parses a token asset unchanged', () => {
        expect(StakingProductAsset.orThrow(token)).toEqual(token);
    });

    it.each([
        ['without a contract', { ...token, contract: '' }],
        ['with an uppercase symbol', { ...token, symbol: 'POL' }],
        ['with an unknown key', { ...token, name: 'Polygon' }],
        ['with an unknown kind', { kind: 'nft' }],
    ])('rejects a token asset %s', (_name, value) => {
        expect(StakingProductAsset.fromUnknown(value).ok).toBe(false);
    });

    it('rejects a native asset with extra data', () => {
        expect(
            StakingProductAsset.fromUnknown({ kind: 'native', contract: '0x' }).ok,
        ).toBe(false);
    });
});

describe('getStakingAssetSymbol', () => {
    it('returns the network symbol for a native asset', () => {
        expect(
            getStakingAssetSymbol({
                networkSymbol: asNetworkSymbol('thod'),
                asset: { kind: 'native' },
            }),
        ).toBe('thod');
    });

    it('returns the token symbol for a token asset', () => {
        expect(getStakingAssetSymbol({ networkSymbol: asNetworkSymbol('eth'), asset: token })).toBe(
            'pol',
        );
    });
});
