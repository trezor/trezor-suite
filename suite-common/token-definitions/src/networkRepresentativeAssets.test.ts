import { getMainnets } from '@suite-common/wallet-config';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { buildNetworkRepresentativeAssets } from './networkRepresentativeAssets';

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
