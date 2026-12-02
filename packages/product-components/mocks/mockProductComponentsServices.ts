import { type NetworkSymbol } from '@trezor/network-module-types';

import { type ProductComponentsServices } from '../src/services/ProductComponentsServices';

const placeholderIcon =
    'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"%3E%3Ccircle cx="16" cy="16" r="16" fill="%236277bf"/%3E%3Cpath d="M16 5l7 11-7 11-7-11z" fill="white"/%3E%3C/svg%3E';

// Plain functions instead of `mock()`: stories render it in a browser, where Jest does not exist.
export const mockProductComponentsServices = (): ProductComponentsServices => ({
    networks: {
        isWrappedNativeToken: () => false,
        networkIcon: {
            getCryptoIcon: () => placeholderIcon,
            getNetworkIcon: () => placeholderIcon,
            hasCryptoIcon: () => true,
            hasNetworkIcon: (symbol): symbol is NetworkSymbol => !!symbol,
            getTokenLogoIdentifiers: (_symbol, contract) => (contract ? [contract] : []),
        },
    },
});
