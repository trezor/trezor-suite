import { type NetworkConfigState, asNetworkSymbol } from '@trezor/network-module-types';

export const storyState: NetworkConfigState = {
    networks: {
        [asNetworkSymbol('btc')]: { name: 'Bitcoin', displaySymbol: 'BTC' },
        [asNetworkSymbol('test')]: { name: 'Bitcoin Testnet', testnet: true },
        [asNetworkSymbol('eth')]: {
            name: 'Ethereum',
            displaySymbol: 'ETH',
            coingeckoId: 'ethereum',
            features: ['tokens'],
        },
        [asNetworkSymbol('ltc')]: { name: 'Litecoin' },
        [asNetworkSymbol('ada')]: { name: 'Cardano', features: ['tokens'] },
    },
};
