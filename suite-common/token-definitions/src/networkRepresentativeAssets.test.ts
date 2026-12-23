import { getMainnets } from '@suite-common/wallet-config';
import { asNetworkSymbol, asNetworkSymbols } from '@trezor/network-module-types';

import {
    buildNetworkRepresentativeAssets,
    getEvmRepresentativeAssets,
} from './networkRepresentativeAssets';

it('shows the native coin and the four highest-ranked distinct token contracts', () => {
    const ethereum = asNetworkSymbol('eth');
    const definitions = ['0xAb', '0xab', '0x2', '0x3', '0x4', '0x5'].map((address, index) => ({
        assetPlatformId: 'ethereum',
        address,
        symbol: `token${index}`,
        name: `Token ${index}`,
        marketCap: 10 - index,
    }));

    const assets = buildNetworkRepresentativeAssets({ networks: getMainnets(), definitions });

    expect(assets.get(ethereum)).toEqual([
        { symbol: 'ETH' },
        { symbol: 'TOKEN0', contract: '0xAb' },
        { symbol: 'TOKEN2', contract: '0x2' },
        { symbol: 'TOKEN3', contract: '0x3' },
        { symbol: 'TOKEN4', contract: '0x4' },
    ]);
});

it('previews one distinct token per EVM network, using ranked tokens when ETH repeats', () => {
    const networks = asNetworkSymbols(['eth', 'pol', 'bsc', 'arb', 'base', 'avax']);
    const definitions = [
        { assetPlatformId: 'arbitrum-one', symbol: 'usdc', address: '0x1' },
        { assetPlatformId: 'base', symbol: 'USDC', address: '0x2' },
        { assetPlatformId: 'base', symbol: 'link', address: '0x3' },
    ].map((token, index) => ({ ...token, name: token.symbol, marketCap: 10 - index }));
    const assets = buildNetworkRepresentativeAssets({ networks: getMainnets(), definitions });

    expect(getEvmRepresentativeAssets(networks, assets)).toEqual([
        { networkSymbol: 'eth', symbol: 'ETH' },
        { networkSymbol: 'pol', symbol: 'POL' },
        { networkSymbol: 'bsc', symbol: 'BNB' },
        { networkSymbol: 'arb', symbol: 'USDC', contract: '0x1' },
        { networkSymbol: 'base', symbol: 'LINK', contract: '0x3' },
    ]);
});

it('keeps distinct native tokens from supported EVM networks without a catalogue', () => {
    const networks = asNetworkSymbols(['eth', 'base', 'avax']);
    const assets = buildNetworkRepresentativeAssets({ networks: getMainnets(), definitions: [] });

    expect(getEvmRepresentativeAssets(networks, assets)).toEqual([
        { networkSymbol: 'eth', symbol: 'ETH' },
        { networkSymbol: 'avax', symbol: 'AVAX' },
    ]);
});
