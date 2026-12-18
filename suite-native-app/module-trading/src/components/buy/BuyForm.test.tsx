import { type NetworkModuleRepositoryDep } from '@suite-common/networks';
import { mockNetworkIcon, mockNetworkModuleRepository } from '@suite-common/networks/mocks';
import { tradeApi } from '@suite-common/trading';
import { mockTradingQueryClient } from '@suite-common/trading/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { Form } from '@suite-native/forms';
import { getTranslation } from '@suite-native/intl';
import { act, screen } from '@suite-native/test-utils-store';
import { getInitializedTradingState } from '@suite-native/trading-fixtures';
import { type BuyFormType } from '@suite-native/trading-types';

import { BuyForm } from './BuyForm';
import { useBuyForm } from '../../hooks/buy/useBuyForm';
import {
    type PreloadedStatePartial,
    type TradingTestPreloadedState,
    createTradingFeatureFlags,
    createTradingTestQueryClient,
    renderHookWithTradingProvider,
    renderWithTradingProvider,
} from '../../test-utils/tradingTestUtils';

jest.mock('../../hooks/general/useFocusedValueWatch', () =>
    jest.requireActual('../../hooks/general/useFocusedValueWatch'),
);

jest.mock('../concierge/ConciergeAlert', () => ({
    ConciergeAlert: () => null,
}));

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: jest.fn(), setParams: jest.fn() }),
    useRoute: () => ({ params: {} }),
}));

const services: NativeAnalyticsDep & { networks: NetworkModuleRepositoryDep } = {
    analytics: mockNativeAnalytics(),
    networks: { networkModuleRepository: mockNetworkModuleRepository() },
};

describe('BuyForm', () => {
    const residenceCheckDisabledOverrides: PreloadedStatePartial<TradingTestPreloadedState> = {
        featureFlags: createTradingFeatureFlags(),
        wallet: {
            trading: {
                residence: {
                    country: undefined,
                },
            },
        },
    };

    const renderFormHook = (
        overrides: PreloadedStatePartial<TradingTestPreloadedState> = {},
        queryClient = createTradingTestQueryClient(),
    ) =>
        renderHookWithTradingProvider(() => useBuyForm(), {
            overrides,
            services: { ...services, queryClient },
        });

    const renderBuyForm = (
        overrides: PreloadedStatePartial<TradingTestPreloadedState>,
        form: BuyFormType,
        queryClient = createTradingTestQueryClient(),
    ) =>
        renderWithTradingProvider(<BuyForm />, {
            overrides,
            services: {
                ...services,
                queryClient,
                networks: { networkIcon: mockNetworkIcon(), ...services.networks },
            },
            wrapper: ({ children }) => <Form form={form}>{children}</Form>,
        });

    afterEach(async () => {
        jest.restoreAllMocks();
        await screen.unmount();
    });

    it('should render when buy data are not preloaded', async () => {
        // The buy catalog stays loading.
        jest.spyOn(tradeApi, 'getBuyList').mockReturnValue(new Promise(() => {}));
        const queryClient = mockTradingQueryClient();
        const { result } = await renderFormHook(residenceCheckDisabledOverrides, queryClient);
        const { queryByText, getByText, getByLabelText } = await renderBuyForm(
            residenceCheckDisabledOverrides,
            result.current,
            queryClient,
        );

        expect(getByText(getTranslation('moduleTrading.selectFiat.buy.amountLabel'))).toBeTruthy();
        expect(
            getByLabelText(getTranslation('moduleTrading.selectCoin.buttonTitle')),
        ).toHaveTextContent(
            new RegExp(`^${getTranslation('moduleTrading.selectCoin.buttonTitle')}.$`),
        );
        expect(
            queryByText(getTranslation('moduleTrading.tradingScreen.receiveAccount')),
        ).toBeNull();
        expect(queryByText(getTranslation('moduleTrading.tradingScreen.paymentMethod'))).toBeNull();
        expect(
            queryByText(getTranslation('tradingResidence.locationSettings.countryOfResidence')),
        ).toBeTruthy();
        expect(queryByText(getTranslation('moduleTrading.tradingScreen.provider'))).toBeNull();
        expect(
            queryByText(getTranslation('moduleTrading.tradingScreen.buttons.continue')),
        ).toBeNull();
        // country
        expect(getByText(getTranslation('moduleTrading.notSelected'))).toBeTruthy();
    });

    describe('with preloaded buy data', () => {
        let form: BuyFormType;
        const overrides: PreloadedStatePartial<TradingTestPreloadedState> = {
            wallet: { trading: getInitializedTradingState() },
            featureFlags: createTradingFeatureFlags(),
        };

        beforeEach(async () => {
            const { result } = await renderFormHook(overrides);
            form = result.current;
        });

        it('should render with default values', async () => {
            const { queryByText, getByLabelText, getByText } = await renderBuyForm(overrides, form);

            expect(
                getByText(getTranslation('moduleTrading.selectFiat.buy.amountLabel')),
            ).toBeTruthy();

            expect(
                getByLabelText(getTranslation('moduleTrading.selectFiat.buttonTitle')),
            ).toHaveTextContent(/USD/);
            expect(
                getByLabelText(getTranslation('moduleTrading.selectCoin.buttonTitle')),
            ).toHaveTextContent(
                new RegExp(`^${getTranslation('moduleTrading.selectCoin.buttonTitle')}.$`),
            );

            expect(
                queryByText(getTranslation('moduleTrading.tradingScreen.receiveAccount')),
            ).toBeNull();

            expect(
                getByText(getTranslation('tradingResidence.locationSettings.countryOfResidence')),
            ).toBeTruthy();
            expect(getByText('CZE')).toBeTruthy();

            expect(queryByText(getTranslation('moduleTrading.tradingScreen.provider'))).toBeNull();
            expect(
                queryByText(getTranslation('moduleTrading.tradingScreen.buttons.continue')),
            ).toBeNull();
        });

        it('should render only BuyCard and Done when amount input is active', async () => {
            await act(() => {
                form.setValue('focusedValue', 'fiatValue');
            });
            const { queryByText, getByText } = await renderBuyForm(overrides, form);

            expect(
                getByText(getTranslation('moduleTrading.selectFiat.buy.amountLabel')),
            ).toBeTruthy();
            expect(
                getByText(getTranslation('moduleTrading.selectFiat.sell.amountLabel')),
            ).toBeTruthy();

            expect(
                queryByText(getTranslation('tradingResidence.locationSettings.countryOfResidence')),
            ).toBeNull();
            expect(
                queryByText(getTranslation('moduleTrading.tradingScreen.paymentMethod')),
            ).toBeNull();
            expect(queryByText(getTranslation('moduleTrading.tradingScreen.provider'))).toBeNull();
            expect(
                queryByText(getTranslation('moduleTrading.tradingScreen.buttons.continue')),
            ).toBeNull();
        });
    });
});
