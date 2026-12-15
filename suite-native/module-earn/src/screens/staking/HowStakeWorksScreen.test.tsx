import { type PropsWithChildren } from 'react';

import { type ResolvedStakingProductAccess } from '@suite-common/earn-staking';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { getTranslation } from '@suite-native/intl';
import { act, renderWithStoreProvider } from '@suite-native/test-utils-store';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { HowStakeWorksScreen } from './HowStakeWorksScreen';

const NO_DEVICE_STATE = { device: { selectedDevice: undefined } };

type RemoveEvent = { data: { action: { type: string } } };
const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const MANAGED_STAKE: ResolvedStakingProductAccess = {
    access: 'manage',
    operations: ['stake'],
    disabled: {},
};
let mockIsInfoOnly = false;
let mockStakingAccess = MANAGED_STAKE;
const mockNavigation = {
    addListener: mock<(name: string, listener: (event: RemoveEvent) => void) => () => void>(),
    isFocused: () => true,
    replace: mock<() => void>(),
};

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => mockNavigation,
    useRoute: () => ({
        params: { symbol: 'eth', accountKey: account.key, isInfoOnly: mockIsInfoOnly },
    }),
    useIsFocused: () => true,
    useFocusEffect: jest.fn(),
}));
jest.mock('@suite-native/navigation', () => ({
    ...jest.requireActual('@suite-native/navigation'),
    Screen: ({ children }: PropsWithChildren) => children,
    ScreenHeader: () => null,
}));
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectDeviceAccountsByNetworkSymbol: () => [account],
    selectIsEarnOnboardingConfirmed: () => false,
}));
jest.mock('@suite-common/earn-staking', () => ({
    ...jest.requireActual('@suite-common/earn-staking'),
    useStakingAccess: () => mockStakingAccess,
    useNetworkStakingRate: () => ({ rate: 1, rateKind: 'apy', isPending: false }),
    useNetworkStakingPeriods: () => ({
        entryPeriodDays: 1,
        exitPeriodDays: 1,
        rewardPeriodDays: null,
        nextRewardAt: null,
    }),
}));
jest.mock('@suite-native/earn', () => ({
    ...jest.requireActual('@suite-native/earn'),
    useStakingOperationMessage: () => null,
}));
jest.mock('../../components/earn/HowEarnWorks/stakePresets', () => ({
    useHowStakeWorksPreset: () => ({ benefitItems: [], timelineSections: [] }),
}));
jest.mock('../../components/staking/StakingRateBreakdownBottomSheet', () => ({
    StakingRateBreakdownBottomSheet: () => null,
}));

describe('staking education exit analytics', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockNavigation.addListener.mockReturnValue(() => undefined);
    });

    it.each([true, false])(
        'only counts a funnel exit when infoOnly=%s is false',
        async isInfoOnly => {
            mockIsInfoOnly = isInfoOnly;
            const services: NativeAnalyticsDep = { analytics: mockNativeAnalytics() };
            await renderWithStoreProvider(<HowStakeWorksScreen />, {
                preloadedState: NO_DEVICE_STATE,
                services,
            });
            const listener = mockNavigation.addListener.mock.calls.at(-1)?.[1];
            if (!listener) throw new Error('Missing removal listener');
            await act(() => listener({ data: { action: { type: 'GO_BACK' } } }));

            expect(
                jest.mocked(services.analytics.report).mock.calls.map(([event]) => event),
            ).toEqual(
                isInfoOnly
                    ? []
                    : [
                          {
                              type: 'staking/stake',
                              payload: {
                                  action: 'cancel',
                                  step: 'stake-in-a-nutshell-modal',
                                  networkSymbol: 'eth',
                              },
                          },
                      ],
            );
        },
    );
});

describe('stake availability', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockNavigation.addListener.mockReturnValue(() => undefined);
        mockIsInfoOnly = false;
    });

    afterEach(() => {
        mockStakingAccess = MANAGED_STAKE;
    });

    it('blocks the continue while the platform does not offer stake', async () => {
        mockStakingAccess = { access: 'manage', operations: ['unstake'], disabled: {} };
        const services: NativeAnalyticsDep = { analytics: mockNativeAnalytics() };

        const view = await renderWithStoreProvider(<HowStakeWorksScreen />, {
            preloadedState: NO_DEVICE_STATE,
            services,
        });

        expect(view.getByText(getTranslation('generic.buttons.continue'))).toBeDisabled();
    });

    it('offers the continue while the platform offers stake', async () => {
        const services: NativeAnalyticsDep = { analytics: mockNativeAnalytics() };

        const view = await renderWithStoreProvider(<HowStakeWorksScreen />, {
            preloadedState: NO_DEVICE_STATE,
            services,
        });

        expect(view.getByText(getTranslation('generic.buttons.continue'))).toBeEnabled();
    });
});
