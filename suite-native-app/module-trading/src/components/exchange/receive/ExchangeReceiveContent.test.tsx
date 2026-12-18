import { type NetworkModuleRepositoryDep } from '@suite-common/networks';
import { mockNetworkIcon, mockNetworkModuleRepository } from '@suite-common/networks/mocks';
import { TradingTokenMetadataProvider } from '@suite-common/trading';
import { mockTradingQueryClient } from '@suite-common/trading/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { Form } from '@suite-native/forms';
import { getTranslation } from '@suite-native/intl';
import {
    act,
    renderHookWithStoreProvider,
    renderWithStoreProvider,
} from '@suite-native/test-utils-store';
import {
    btcAsset,
    getExchangeCatalog,
    mercuryoFixedWorstQuote,
    usdcAsset,
} from '@suite-native/trading-fixtures';
import { type ExchangeFormType } from '@suite-native/trading-types';

import { ExchangeReceiveContent } from './ExchangeReceiveContent';
import { useExchangeForm } from '../../../hooks/exchange/useExchangeForm';
import {
    createTradingFeatureFlags,
    createTradingPreloadedState,
} from '../../../test-utils/tradingTestUtils';

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: jest.fn(), setParams: jest.fn() }),
    useRoute: () => ({ params: {} }),
}));

const services: NativeAnalyticsDep & { networks: NetworkModuleRepositoryDep } = {
    analytics: mockNativeAnalytics(),
    networks: { networkModuleRepository: mockNetworkModuleRepository() },
};

const createExchangeQueryClient = () =>
    mockTradingQueryClient({
        exchangeCatalog: { ...getExchangeCatalog(), buyCryptoIds: new Set() },
    });

describe('ExchangeReceiveContent', () => {
    let form: ExchangeFormType;
    let queryClient: ReturnType<typeof createExchangeQueryClient>;
    const preloadedState = createTradingPreloadedState({
        tradeType: 'exchange',
        overrides: {
            featureFlags: createTradingFeatureFlags(),
        },
    });

    const renderForm = () =>
        renderHookWithStoreProvider(() => useExchangeForm(), {
            preloadedState,
            services: { ...services, queryClient },
        });

    const renderExchangeReceiveContent = () =>
        renderWithStoreProvider(<ExchangeReceiveContent />, {
            preloadedState,
            services: {
                ...services,
                networks: { networkIcon: mockNetworkIcon(), ...services.networks },
                queryClient,
            },
            wrapper: ({ children }) => (
                <TradingTokenMetadataProvider>
                    <Form form={form}>{children}</Form>
                </TradingTokenMetadataProvider>
            ),
        });

    beforeEach(async () => {
        queryClient = createExchangeQueryClient();
        const { result } = await renderForm();
        form = result.current;
    });

    it('should render all components', async () => {
        await act(() => {
            form.setValue('sendAsset', btcAsset);
            form.setValue('receiveAsset', usdcAsset);
            form.setValue('quote', {
                ...mercuryoFixedWorstQuote,
                send: btcAsset.cryptoId,
                receive: usdcAsset.cryptoId,
            });
        });
        const { getByText, getByLabelText } = await renderExchangeReceiveContent();

        expect(
            getByLabelText(getTranslation('moduleTrading.selectCoin.buttonTitle')),
        ).toHaveTextContent(/USDC/);
        expect(
            getByLabelText(getTranslation('moduleTrading.selectCoin.amountLabel')),
        ).toHaveDisplayValue('0.00083554');
        expect(getByText(getTranslation('moduleTrading.tradingScreen.balance'))).toBeOnTheScreen();
        expect(getByText('- ' + usdcAsset.symbol)).toBeOnTheScreen();
    });

    it('should render base currency placeholder when no quote is loaded', async () => {
        await act(() => {
            form.setValue('sendAsset', usdcAsset);
            form.setValue('receiveAsset', btcAsset);
        });
        const { getByText, queryByText } = await renderExchangeReceiveContent();

        expect(getByText('$')).toBeOnTheScreen();
        expect(getByText('0.0')).toBeOnTheScreen();
        expect(queryByText(new RegExp(btcAsset.cryptoId))).not.toBeOnTheScreen();
    });
});
