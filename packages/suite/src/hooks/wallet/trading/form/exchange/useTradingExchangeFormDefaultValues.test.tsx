import { type CryptoId } from 'invity-api';

import { QueryClientProvider } from '@suite-common/react-query';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { TRADING_DEFAULT_CRYPTO_CURRENCY, getCryptoId } from '@suite-common/trading';
import { mockTradingInfoCatalog, mockTradingQueryClient } from '@suite-common/trading/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useTradingExchangeFormDefaultValues } from './useTradingExchangeFormDefaultValues';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const BTC_ACCOUNT = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const ETH_ACCOUNT = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const DEFAULT_RECEIVE_CRYPTO_ID = getCryptoId(TRADING_DEFAULT_CRYPTO_CURRENCY);
const ETH_CRYPTO_ID = getCryptoId(asNetworkSymbol('eth'));
const UNKNOWN_ETH_TOKEN_CRYPTO_ID = getCryptoId(
    asNetworkSymbol('eth'),
    '0x0000000000000000000000000000000000000001',
);

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectVisibleDeviceAccounts: () => [BTC_ACCOUNT, ETH_ACCOUNT],
}));

const renderDefaultValues = (receiveCryptoId?: CryptoId) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: mockInitialAppState,
    });
    const queryClient = mockTradingQueryClient({ infoCatalog: mockTradingInfoCatalog() });

    const { result } = renderHookWithStoreProvider(
        () => useTradingExchangeFormDefaultValues(ETH_ACCOUNT.key, ETH_CRYPTO_ID, receiveCryptoId),
        {
            services,
            wrapper: ({ children }) => (
                <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
            ),
        },
    );

    return result.current.defaultValues;
};

describe('useTradingExchangeFormDefaultValues', () => {
    it('receives the default asset without a receive asset option', () => {
        expect(renderDefaultValues().receiveCryptoSelect?.id).toBe(DEFAULT_RECEIVE_CRYPTO_ID);
    });

    it('receives the asset from the receive asset option', () => {
        const ltcCryptoId = getCryptoId(asNetworkSymbol('ltc'));

        expect(renderDefaultValues(ltcCryptoId).receiveCryptoSelect?.id).toBe(ltcCryptoId);
    });

    it('receives the default asset when the receive asset option matches the sell asset', () => {
        expect(renderDefaultValues(ETH_CRYPTO_ID).receiveCryptoSelect?.id).toBe(
            DEFAULT_RECEIVE_CRYPTO_ID,
        );
    });

    it('receives the default asset when the receive asset option does not resolve', () => {
        expect(renderDefaultValues(UNKNOWN_ETH_TOKEN_CRYPTO_ID).receiveCryptoSelect?.id).toBe(
            DEFAULT_RECEIVE_CRYPTO_ID,
        );
    });
});
