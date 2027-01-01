import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { initialState as selectedAccountInitialState } from '@suite/account';
import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { mockStakingServices } from '@suite-common/earn-staking/mocks';
import { mockNetworkIcon, mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type DeviceUniquePath } from '@trezor/connect';
import { type StaticSessionId } from '@trezor/device-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { HomeAssetDashboard } from './HomeAssetDashboard';
import { type MockSuiteState, mockInitialAppState } from '../../../mocks/mockInitialAppState';

global.ResizeObserver = class MockedResizeObserver {
    observe = jest.fn();
    unobserve = jest.fn();
    disconnect = jest.fn();
};

const DEVICE_STATE = '1stTestnetAddress@device_id:0' as StaticSessionId;
const DEVICE_PATH = '1' as DeviceUniquePath;

const BTC = asNetworkSymbol('btc');

type HomeAssetDashboardTestDeps = WithServices<DesktopAnalyticsDep>;

const getInitialState = (): MockSuiteState => ({
    ...mockInitialAppState,
    networks: mockNetworksState([BTC]),
    device: {
        ...mockInitialAppState.device,
        selectedDevice: mockSuiteDevice({
            path: DEVICE_PATH,
            state: { staticSessionId: DEVICE_STATE },
        }),
    },
    wallet: {
        ...mockInitialAppState.wallet,
        selectedAccount: selectedAccountInitialState,
        accounts: [],
        settings: { ...mockInitialAppState.wallet.settings, enabledNetworks: [BTC] },
    },
});

describe('HomeAssetDashboard', () => {
    it('shows the discovery error and retry alongside the asset table after partial discovery', () => {
        const state = getInitialState();
        const { services } = createTestCompositionRoot<HomeAssetDashboardTestDeps, MockSuiteState>({
            preloadedState: {
                ...state,
                wallet: {
                    ...state.wallet,
                    // The failed run carries the details the card would otherwise list.
                    discovery: { [DEVICE_PATH]: { status: 'failed', error: 'Websocket timeout' } },
                    accounts: [
                        mockWalletAccount({
                            symbol: BTC,
                            deviceState: DEVICE_STATE,
                            balance: '10000000',
                            formattedBalance: '0.1',
                        }),
                        mockWalletAccount(
                            {
                                symbol: BTC,
                                deviceState: DEVICE_STATE,
                                descriptor: asAccountDescriptor('failedBtcAccount'),
                                index: 1,
                            },
                            undefined,
                            { failed: true, error: 'Network request failed' },
                        ),
                    ],
                },
            },
            services: () => ({ analytics: mockDesktopAnalytics() }),
        });

        renderWithProviders(
            {
                ...services,
                staking: mockStakingServices(),
                networks: { networkIcon: mockNetworkIcon() },
            },
            <HomeAssetDashboard />,
        );

        expect(screen.getByTestId('@dashboard/home-asset-table')).toBeInTheDocument();
        expect(screen.getByTestId('@dashboard/home-asset/failed-accounts')).toBeInTheDocument();
        expect(screen.queryByText(/Websocket timeout/)).not.toBeInTheDocument();
        expect(
            screen.getByTestId('@dashboard/home-asset/failed-accounts/retry'),
        ).toBeInTheDocument();
    });

    it('warns with a retry when discovery failed as a whole, though no account is marked failed', () => {
        const state = getInitialState();
        const { services } = createTestCompositionRoot<HomeAssetDashboardTestDeps, MockSuiteState>({
            preloadedState: {
                ...state,
                wallet: {
                    ...state.wallet,
                    discovery: { [DEVICE_PATH]: { status: 'failed', error: 'Websocket timeout' } },
                    accounts: [
                        mockWalletAccount({
                            symbol: BTC,
                            deviceState: DEVICE_STATE,
                            balance: '10000000',
                            formattedBalance: '0.1',
                        }),
                    ],
                },
            },
            services: () => ({ analytics: mockDesktopAnalytics() }),
        });

        renderWithProviders(
            { ...services, networks: { networkIcon: mockNetworkIcon() } },
            <HomeAssetDashboard />,
        );

        expect(screen.getByTestId('@dashboard/home-asset-table')).toBeInTheDocument();
        expect(
            screen.getByTestId('@dashboard/home-asset/failed-accounts/retry'),
        ).toBeInTheDocument();
    });

    it('shows a wallet holding nothing an empty state instead of the table', () => {
        const { services } = createTestCompositionRoot<HomeAssetDashboardTestDeps, MockSuiteState>({
            preloadedState: getInitialState(),
            services: () => ({ analytics: mockDesktopAnalytics() }),
        });

        renderWithProviders(
            { ...services, networks: { networkIcon: mockNetworkIcon() } },
            <HomeAssetDashboard />,
        );

        expect(screen.getByTestId('@dashboard/home-asset/empty-state')).toBeInTheDocument();
        expect(screen.getByTestId('@dashboard/wallet-ready')).toBeInTheDocument();
        expect(screen.queryByTestId('@dashboard/home-asset')).not.toBeInTheDocument();
    });

    it('asks a freshly onboarded user with an empty wallet for feedback', () => {
        const { services } = createTestCompositionRoot<HomeAssetDashboardTestDeps, MockSuiteState>({
            preloadedState: {
                ...getInitialState(),
                flags: { ...mockInitialAppState.flags, showOnboardingFeedbackBanner: true },
            },
            services: () => ({ analytics: mockDesktopAnalytics() }),
        });

        renderWithProviders(
            { ...services, networks: { networkIcon: mockNetworkIcon() } },
            <HomeAssetDashboard />,
        );

        expect(screen.getByTestId('@dashboard/onboarding-feedback-banner')).toBeInTheDocument();
    });

    it('does not ask for feedback under a discovery error, even right after onboarding', () => {
        const state = getInitialState();
        const { services } = createTestCompositionRoot<HomeAssetDashboardTestDeps, MockSuiteState>({
            preloadedState: {
                ...state,
                flags: { ...mockInitialAppState.flags, showOnboardingFeedbackBanner: true },
                wallet: {
                    ...state.wallet,
                    discovery: { [DEVICE_PATH]: { status: 'failed', error: 'Websocket timeout' } },
                    accounts: [
                        // Discovery stores a failed account as empty.
                        mockWalletAccount(
                            { symbol: BTC, deviceState: DEVICE_STATE, empty: true },
                            undefined,
                            {
                                failed: true,
                                error: 'Network request failed',
                            },
                        ),
                    ],
                },
            },
            services: () => ({ analytics: mockDesktopAnalytics() }),
        });

        renderWithProviders(
            { ...services, networks: { networkIcon: mockNetworkIcon() } },
            <HomeAssetDashboard />,
        );

        expect(screen.getByTestId('@dashboard/home-asset/empty-state')).toBeInTheDocument();
        expect(screen.queryByTestId('@dashboard/wallet-ready')).not.toBeInTheDocument();
        expect(
            screen.queryByTestId('@dashboard/onboarding-feedback-banner'),
        ).not.toBeInTheDocument();
    });
});
