import '@suite-common/test-utils/globalOverrides';

import { act, fireEvent, screen } from '@testing-library/react';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type DesktopDeviceState } from '@suite/device';
import { type RouterState, type SuiteRouterHistoryDep } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { type SuiteLifecycleState } from '@suite/suite-lifecycle';
import { type AnalyticsState } from '@suite-common/analytics-redux';
import { mockNetworkIcon } from '@suite-common/networks/mocks';
import {
    type PersistentDeviceDataState,
    persistentDeviceDataInitialState,
} from '@suite-common/persistent-device-data';
import {
    type AcquiredDevice,
    type GetAllowPrereleaseDep,
    type Message,
    type ReportSecurityCheckDep,
    type RerunFwAuthenticityChecksCallDep,
    type ShouldRetryFirmwareRevisionCheckErrorDep,
} from '@suite-common/suite-types';
import {
    defaultDevicePersistentData,
    mockGetAllowPrerelease,
    mockReportSecurityCheck,
    mockRerunFwAuthenticityChecksCall,
    mockShouldRetryFirmwareRevisionCheckError,
    mockSuiteDevice,
} from '@suite-common/suite-types/mocks';
import { isDeviceAcquired } from '@suite-common/suite-utils';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type TransportInfo } from '@trezor/connect';
import { mock } from '@trezor/dependency-injection';
import { isLinux } from '@trezor/env-utils';
import { type WithServices } from '@trezor/redux-utils';
import { type SuiteState } from '@trezor/suite';
import {
    type MockSuiteState,
    findByTestId,
    mockInitialAppState,
    renderWithProviders,
} from '@trezor/suite/mocks';
import { type DeepPartial } from '@trezor/type-utils';

import { Preloader } from './Preloader';

const networkIcon = mockNetworkIcon();

jest.mock('@trezor/env-utils', () => ({
    ...jest.requireActual('@trezor/env-utils'),
    isLinux: jest.fn(() => true),
}));

class ResizeObserverMock {
    observe = jest.fn();
    unobserve = jest.fn();
    disconnect = jest.fn();
}

window.ResizeObserver = ResizeObserverMock;

// !!! Must be a stable reference, else it will break some hooks / memoization and causes inf. re-renders
const translationStringMock = (id: string) => id;

jest.mock('@suite/intl', () => ({
    ...jest.requireActual('@suite/intl'),
    Translation: ({ id }: any) => <span data-testid={id}>{id}</span>,
    useTranslation: () => ({ translationString: translationStringMock }),
}));

// @trezor/connect fetching ethereum definitions

// Preloader/LottieAnimation fetch videos
jest.mock('cross-fetch', () => ({
    __esModule: true,
    default: () => Promise.resolve({ ok: false }),
}));

jest.mock('@suite-common/tx-simulation', () => ({}));

const createTransportInfo = (transportInfo: Partial<TransportInfo>): TransportInfo => ({
    type: 'NodeUsbTransport',
    apiType: 'usb',
    version: '',
    ...transportInfo,
});

const defaultDevice = mockSuiteDevice();
if (!isDeviceAcquired(defaultDevice)) {
    throw `${mockSuiteDevice.name}() must return an AcquiredDevice here.`;
}
// Derived from defaultDevice, so that it passes the invariability check
const matchingDevicePersistentData = {
    ...defaultDevicePersistentData,
    device_id: defaultDevice.features.device_id,
    unit_color: defaultDevice.features.unit_color,
    internal_model: defaultDevice.features.internal_model,
};
const compromisedDevice: AcquiredDevice = {
    ...defaultDevice,
    authenticityChecks: {
        firmwareRevision: { success: false, error: 'revision-mismatch' },
        firmwareHash: { success: false, error: 'hash-mismatch' },
    },
};

type GetInitialStateProps = {
    suite?: Partial<SuiteState>;
    suiteLifecycle?: Partial<SuiteLifecycleState>;
    router?: Partial<RouterState>;
    // I am not happy about `DeepPartial` here, but it would be hell to fix all the fixtures
    device?: DeepPartial<DesktopDeviceState>;
    analytics?: Partial<AnalyticsState>;
    persistentDeviceData?: PersistentDeviceDataState;
    messageSystem?: Partial<MockSuiteState['messageSystem']>;
};

const getInitialState = ({
    suite,
    suiteLifecycle,
    router,
    device,
    analytics,
    messageSystem,
    // Manual Device Check already passed by default, so that InteractiveDeviceChecksFlow is not displayed
    persistentDeviceData = { devices: [matchingDevicePersistentData] },
}: GetInitialStateProps = {}): MockSuiteState => ({
    ...mockInitialAppState,
    router: { ...mockInitialAppState.router, ...router } as unknown as RouterState,
    device: { ...mockInitialAppState.device, ...device } as DesktopDeviceState,
    analytics: { ...mockInitialAppState.analytics, ...analytics },
    messageSystem: { ...mockInitialAppState.messageSystem, ...messageSystem },
    persistentDeviceData,
    suite: {
        ...mockInitialAppState.suite,
        transport: { transports: [] },
        ...suite,
    },
    suiteLifecycle: {
        ...mockInitialAppState.suiteLifecycle,
        lifecycle: {
            status: 'ready',
        },
        ...suiteLifecycle,
    },
    wallet: {
        ...mockInitialAppState.wallet,
        selectedAccount: mockInitialAppState.wallet?.selectedAccount ?? { account: null },
        accounts: mockInitialAppState.wallet?.accounts ?? [],
    },
});

type PreloaderTestServices = DesktopAnalyticsDep &
    DesktopApiDep<'getBridgeStatus' | 'getBridgeSettings' | 'on' | 'removeAllListeners'> &
    GetAllowPrereleaseDep &
    ReportSecurityCheckDep &
    RerunFwAuthenticityChecksCallDep &
    ShouldRetryFirmwareRevisionCheckErrorDep &
    SuiteRouterHistoryDep;

type PreloaderTestDeps = WithServices<PreloaderTestServices>;

const createServices = (): PreloaderTestServices => ({
    desktopApi: {
        getBridgeStatus: () =>
            Promise.resolve({ success: true, payload: { service: true, process: true } }),
        getBridgeSettings: () =>
            Promise.resolve({ success: true, payload: { doNotStartOnStartup: false } }),
        on: () => {},
        removeAllListeners: () => {},
    },
    analytics: mockDesktopAnalytics(),
    getAllowPrerelease: mockGetAllowPrerelease(),
    reportSecurityCheck: mockReportSecurityCheck(),
    rerunFwAuthenticityChecksCall: mockRerunFwAuthenticityChecksCall(),
    shouldRetryFirmwareRevisionCheckError: mockShouldRetryFirmwareRevisionCheckError(),
    suiteRouterHistory: mockSuiteRouterHistory(),
});

const Index = ({ app }: any) => <Preloader>{app || 'foo'}</Preloader>;

describe(`${Preloader.name} component`, () => {
    beforeAll(() => {
        const originalWarn = console.warn;

        jest.spyOn(console, 'warn').mockImplementation((...args) => {
            const warningMessage = args[0];

            if (
                (typeof warningMessage === 'string' &&
                    warningMessage.startsWith('Firmware hash check failed!')) ||
                warningMessage.startsWith('Firmware revision check failed')
            ) {
                return;
            }

            originalWarn(...args);
        });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('Loading: suite is loading', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suiteLifecycle: {
                    lifecycle: {
                        status: 'loading',
                    },
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );
        expect(findByTestId('@suite/loading')).not.toBeNull();

        unmount();
    });

    it('Ready: a link to a page Suite no longer has, as the retired staking tab, shows the 404 page', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                router: {
                    pathname: '/accounts/staking' as RouterState['pathname'],
                    hash: '#/eth/0/normal',
                    app: 'unknown',
                    route: undefined,
                    params: undefined,
                },
            }),
            services: createServices,
        });
        const { queryByText, unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('TR_404_TITLE')).not.toBeNull();
        expect(findByTestId('TR_404_GO_TO_DASHBOARD')).not.toBeNull();
        expect(queryByText('foo')).not.toBeInTheDocument();

        unmount();
    });

    it('Loading: router is loading', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                router: {
                    loaded: false,
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );
        expect(findByTestId('@suite/loading')).not.toBeNull();

        unmount();
    });

    it('Loading: transport is not set yet', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: undefined,
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );
        expect(findByTestId('@suite/loading')).not.toBeNull();

        unmount();
    });

    it('Loading: initially connected device is not in the reducer yet', () => {
        const transport = createTransportInfo({ type: 'BridgeTransport', initialDeviceCount: 1 });
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({ suite: { transport: { transports: [transport] } } }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );
        expect(findByTestId('@suite/loading')).not.toBeNull();

        unmount();
    });

    it('Initially connected device is not awaited for more than 10 seconds', () => {
        jest.useFakeTimers();
        const transport = createTransportInfo({ type: 'BridgeTransport', initialDeviceCount: 1 });
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({ suite: { transport: { transports: [transport] } } }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );
        expect(findByTestId('@suite/loading')).not.toBeNull();

        act(() => jest.advanceTimersByTime(10_000));

        expect(screen.queryByTestId('@suite/loading')).toBeNull();
        expect(findByTestId('@connect-device-prompt')).not.toBeNull();

        unmount();
    });

    it('Remembered device is in the reducer', () => {
        const device = mockSuiteDevice({ firmware: 'required', connected: true });
        const transport = createTransportInfo({ type: 'BridgeTransport', initialDeviceCount: 1 });
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: { transport: { transports: [transport] } },
                device: { devices: [device], selectedDevice: device },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(screen.queryByTestId('@suite/loading')).toBeNull();
        expect(findByTestId('@connect-device-prompt')).not.toBeNull();

        unmount();
    });

    it('No transport', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState(),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );
        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        expect(findByTestId('TR_NO_TRANSPORT')).not.toBeNull();

        unmount();
    });

    it('Killswitch is displayed before the analytics consent', () => {
        const killswitchMessage: Message = {
            id: 'killswitch',
            priority: 100,
            dismissible: false,
            variant: 'critical',
            category: 'feature',
            headline: { en: 'Killswitch headline', es: '', cs: '', de: '', fr: '', pt: '' },
            content: { en: 'Killswitch content', es: '', cs: '', de: '', fr: '', pt: '' },
            feature: [{ domain: 'killswitch', flag: true }],
        };
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                analytics: { confirmed: false },
                messageSystem: {
                    config: {
                        version: 1,
                        timestamp: '2026-01-01T00:00:00+00:00',
                        sequence: 1,
                        actions: [{ conditions: [], message: killswitchMessage }],
                    },
                    validMessages: { banner: [], context: [], modal: [], feature: ['killswitch'] },
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon }, reloadApp: () => {} },
            <Index app={services.store.getState().router.app} />,
        );
        expect(screen.queryByText('Killswitch headline')).not.toBeNull();

        unmount();
    });

    it('marks suite:interactive once the loading screen made way for the app', () => {
        const performanceMark = mock<Performance['mark']>();
        performance.mark = performanceMark;
        performance.measure = mock<Performance['measure']>();

        const loading = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suiteLifecycle: { lifecycle: { status: 'loading' } },
            }),
            services: createServices,
        });
        const { unmount: unmountLoading } = renderWithProviders(
            { ...loading.services, networks: { networkIcon } },
            <Index app={loading.services.store.getState().router.app} />,
        );

        expect(findByTestId('@suite/loading')).not.toBeNull();
        expect(performanceMark).not.toHaveBeenCalled();

        unmountLoading();

        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState(),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(screen.queryByTestId('@suite/loading')).toBeNull();
        expect(performanceMark).toHaveBeenCalledWith('suite:interactive');

        unmount();
        delete (performance as { mark?: Performance['mark'] }).mark;
        delete (performance as { measure?: Performance['measure'] }).measure;
    });

    it('Bridge transport, no device', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();

        unmount();
    });

    it('WebUSB transport, no device', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'WebUsbTransport' })] },
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        // expect(findByTestId('web-usb-button')).not.toBeNull();

        unmount();
    });

    it('Unacquired device', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: {
                    selectedDevice: mockSuiteDevice({
                        transportSessionOwner: 'foo',
                        type: 'unacquired',
                    }),
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        fireEvent.click(findByTestId('@onboarding/troubleshooting-tips/button'));
        expect(findByTestId('TR_ACQUIRE_DEVICE_TITLE')).not.toBeNull();

        unmount();
    });

    it('Unreadable device: webusb HID', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'WebUsbTransport' })] },
                },
                device: {
                    selectedDevice: mockSuiteDevice({
                        type: 'unreadable',
                        error: 'unable to open device',
                        hid: true,
                    }),
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        expect(findByTestId('@connect-device-prompt/unreadable-unknown')).not.toBeNull();

        unmount();
    });

    it('Unreadable device: missing udev on Linux', () => {
        (isLinux as jest.Mock).mockImplementation(() => true);

        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: {
                    selectedDevice: mockSuiteDevice({
                        type: 'unreadable',
                        error: 'LIBUSB_ERROR_ACCESS',
                    }),
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        fireEvent.click(findByTestId('@onboarding/troubleshooting-tips/button'));
        expect(findByTestId('@connect-device-prompt/unreadable-udev')).not.toBeNull();

        unmount();
    });

    it('Unreadable device: missing udev on non-Linux os (should never happen)', () => {
        (isLinux as jest.Mock).mockImplementation(() => false);

        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: {
                    selectedDevice: mockSuiteDevice({
                        type: 'unreadable',
                        error: 'LIBUSB_ERROR_ACCESS',
                    }),
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        expect(findByTestId('@connect-device-prompt/unreadable-unknown')).not.toBeNull();

        unmount();
    });

    it('Unreadable device: unknown error', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: {
                    selectedDevice: mockSuiteDevice({
                        type: 'unreadable',
                        error: 'Unexpected error',
                    }),
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        expect(findByTestId('@connect-device-prompt/unreadable-unknown')).not.toBeNull();

        unmount();
    });

    it('Unknown device (should never happen)', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: {
                    selectedDevice: mockSuiteDevice({
                        transportSessionOwner: 'foo',
                        features: undefined,
                    }),
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        fireEvent.click(findByTestId('@onboarding/troubleshooting-tips/button'));
        expect(findByTestId(/TR_UNKNOWN_DEVICE/)).not.toBeNull();

        unmount();
    });

    it('Seedless device', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: { selectedDevice: mockSuiteDevice({ mode: 'seedless' }) },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        fireEvent.click(findByTestId('@onboarding/troubleshooting-tips/button'));
        expect(findByTestId('TR_SEEDLESS_SETUP_IS_NOT_SUPPORTED_TITLE')).not.toBeNull();

        unmount();
    });

    it('Recovery mode device', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: { selectedDevice: mockSuiteDevice({}, { recovery_status: 'Recovery' }) },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        expect(findByTestId(/TR_DEVICE_IN_RECOVERY_MODE/)).not.toBeNull();
        expect(findByTestId('TR_CONTINUE')).not.toBeNull();

        unmount();
    });

    it('Not initialized device', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: { selectedDevice: mockSuiteDevice({ mode: 'initialize' }) },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        expect(findByTestId(/TR_DEVICE_NOT_INITIALIZED/)).not.toBeNull();
        expect(findByTestId('TR_GO_TO_ONBOARDING')).not.toBeNull();

        unmount();
    });

    it('Bootloader device with installed firmware', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: {
                    selectedDevice: mockSuiteDevice(
                        { mode: 'bootloader' },
                        { firmware_present: true, bootloader_mode: true },
                    ),
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        expect(findByTestId('TR_DEVICE_CONNECTED_BOOTLOADER')).not.toBeNull();
        fireEvent.click(findByTestId('@onboarding/troubleshooting-tips/button'));
        expect(findByTestId('TR_DEVICE_CONNECTED_BOOTLOADER_RECONNECT')).not.toBeNull();

        unmount();
    });

    // Fresh or factory-reset device always needs Manual Device Check, regardless of persistent device data
    it('Bootloader device without firmware', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: {
                    selectedDevice: mockSuiteDevice(
                        { mode: 'bootloader', connected: true },
                        { firmware_present: false, bootloader_mode: true, initialized: false },
                    ),
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@onboarding/device-check/setup-button')).not.toBeNull();

        unmount();
    });

    it('Initialized device missing in persistent device data', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: { selectedDevice: mockSuiteDevice({ connected: true }) },
                persistentDeviceData: persistentDeviceDataInitialState,
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            services,
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@onboarding/complete-onboarding')).not.toBeNull();

        unmount();
    });

    it('Not initialized device missing in persistent device data', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: {
                    selectedDevice: mockSuiteDevice(
                        { mode: 'initialize', connected: true },
                        { initialized: false },
                    ),
                },
                persistentDeviceData: persistentDeviceDataInitialState,
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            services,
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@onboarding/device-check/setup-button')).not.toBeNull();

        unmount();
    });

    it('displays DeviceCompromised when shouldDisplayDeviceCompromised is true', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                device: { selectedDevice: compromisedDevice },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );
        expect(findByTestId('@device-compromised')).not.toBeNull();

        unmount();
    });

    it('Required FW update device', () => {
        const { services } = createTestCompositionRoot<PreloaderTestDeps, MockSuiteState>({
            preloadedState: getInitialState({
                suite: {
                    transport: { transports: [createTransportInfo({ type: 'BridgeTransport' })] },
                },
                device: {
                    selectedDevice: mockSuiteDevice({ firmware: 'required', connected: true }),
                },
            }),
            services: createServices,
        });
        const { unmount } = renderWithProviders(
            { ...services, networks: { networkIcon } },
            <Index app={services.store.getState().router.app} />,
        );

        expect(findByTestId('@connect-device-prompt')).not.toBeNull();
        expect(findByTestId(/FW_CAPABILITY_UPDATE_REQUIRED/)).not.toBeNull();
        expect(findByTestId('TR_JUST_INSTALL')).not.toBeNull();

        unmount();
    });
});
