import { networksCollection } from '@suite-common/wallet-config';

import { buildNetworkAssetCatalog } from './networkAssetCatalog';

it('lists native coins first, then tokens in catalogue order across mainnets', () => {
    const networks = networksCollection.filter(
        ({ symbol }) => symbol === 'eth' || symbol === 'tsep' || symbol === 'sol',
    );

    const assets = buildNetworkAssetCatalog({
        networks,
        definitions: [
            {
                assetPlatformId: 'solana',
                address: 'Mint',
                symbol: 'usdc',
                name: 'USD Coin',
                marketCap: 20,
            },
            {
                assetPlatformId: 'ethereum',
                address: '0xAb',
                symbol: 'link',
                name: 'Chainlink',
                marketCap: 10,
            },
        ],
    });

    expect(assets).toEqual([
        { networkSymbol: 'eth', symbol: 'ETH', name: 'Ethereum' },
        { networkSymbol: 'sol', symbol: 'SOL', name: 'Solana' },
        { networkSymbol: 'sol', symbol: 'USDC', name: 'USD Coin', contract: 'Mint' },
        { networkSymbol: 'eth', symbol: 'LINK', name: 'Chainlink', contract: '0xAb' },
    ]);
});
