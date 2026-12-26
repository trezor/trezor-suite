import '@suite-common/test-utils/globalOverrides';

import { act, screen, waitFor } from '@testing-library/react';

import { modalReducer } from '@suite/modal';
import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { mockConnectDevice, mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import {
    type RunPassphraseWalletAddingDiscoveryThunkDeps,
    prepareDiscoveryReducer,
    runPassphraseWalletAddingDiscoveryThunk,
} from '@suite-common/wallet-core';
import { type Discovery } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import TrezorConnect, {
    UI_EVENT,
    UI_EVENTS,
    UI_REQUEST,
    UI_REQUESTS,
    asDeviceUniquePath,
} from '@trezor/connect';
import { type UiEventMessage, type UiRequestMessage } from '@trezor/connect-common';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createDeferred } from '@trezor/utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { PassphraseModal } from './PassphraseModal';
import { mockInitialAppState } from '../../../../../../mocks/mockInitialAppState';

type DevicePrompt = UiEventMessage | UiRequestMessage;

const devicePath = asDeviceUniquePath('device-path');
const device = mockSuiteDevice({ path: devicePath, instance: 1, connected: true });
const connectDevice = mockConnectDevice({ path: devicePath });

const discoveryReducer = prepareDiscoveryReducer(undefined);

// Adding a previously used passphrase wallet, started from the device switcher.
const discovery: Discovery = {
    [devicePath]: {
        status: 'starting',
        trigger: 'add-wallet',
        isAddingHiddenWallet: true,
        isAddingExistingWallet: true,
        useScopedCallIds: true,
    },
};

const initialState = {
    ...mockInitialAppState,
    networks: mockNetworksState([asNetworkSymbol('btc')]),
    device: { ...mockInitialAppState.device, devices: [device], selectedDevice: device },
    wallet: {
        ...mockInitialAppState.wallet,
        discovery,
    },
};
type State = typeof initialState;

const pinMatrixRequest: DevicePrompt = {
    event: UI_REQUEST,
    type: UI_REQUESTS.REQUEST_PIN,
    payload: { device: connectDevice },
    requestId: 'pin-request',
};

const pinEntryOnDevice: DevicePrompt = {
    event: UI_EVENT,
    type: UI_EVENTS.BUTTON_REQUEST,
    payload: { device: connectDevice, code: 'ButtonRequest_PinEntry' },
};

const passphraseRequest: DevicePrompt = {
    event: UI_REQUEST,
    type: UI_REQUESTS.REQUEST_PASSPHRASE,
    payload: { device: connectDevice },
    requestId: 'passphrase-request',
};

// Starts adding the passphrase wallet and stops where Connect reads the state of the device, which
// is when the device shows its prompts. `showOnDevice` emits one of them for a given call.
const startAddingPassphraseWallet = async () => {
    const { services } = createTestCompositionRoot<
        RunPassphraseWalletAddingDiscoveryThunkDeps,
        State
    >({
        reducer: (state = initialState, action) => ({
            ...state,
            modal: modalReducer(state.modal, action),
            wallet: {
                ...state.wallet,
                discovery: discoveryReducer(state.wallet.discovery, action),
            },
        }),
        preloadedState: initialState,
        services: () => ({
            analytics: mockAnalytics<AnalyticsSharedEvents>(),
            getTradedAccountKeys: mockGetTradedAccountKeys(),
            reportSecurityCheck: jest.fn(),
            connectInitUIEventHooks: {},
            getTrezorConnect: () => TrezorConnect,
        }),
        extra: { thunks: { fetchAndSaveMetadata: jest.fn() } },
    });

    const deviceState = createDeferred<Awaited<ReturnType<typeof TrezorConnect.getDeviceState>>>();
    jest.mocked(TrezorConnect.getDeviceState).mockReturnValue(deviceState.promise);

    renderWithProviders(services, <PassphraseModal device={device} />);
    const run = services.store.dispatch(runPassphraseWalletAddingDiscoveryThunk({ device }));
    await waitFor(() => expect(TrezorConnect.getDeviceState).toHaveBeenCalled());
    const flowCallId = jest.mocked(TrezorConnect.getDeviceState).mock.calls[0]?.[0]?.callId;

    const { emitTestEvent } = testMocks.getTrezorConnectMock();

    return {
        // A prompt of the call that adds the wallet, which the flow listens to.
        showOnDevice: ({ event, ...prompt }: DevicePrompt) =>
            act(() => emitTestEvent(event, { ...prompt, callId: flowCallId })),
        // A prompt of any other call reaches the device modal through the global handler.
        showForAnotherCall: ({ event: _, ...prompt }: DevicePrompt) =>
            act(() => services.store.dispatch({ ...prompt, callId: 'another-call' })),
        disconnectDevice: async () => {
            deviceState.resolve({
                success: false,
                error: { message: 'Device disconnected', code: 'Device_Disconnected' },
            });
            await act(() => run);
        },
    };
};

const queryPassphraseInput = () => screen.queryByTestId('@passphrase/input');

describe('PassphraseModal on a locked device', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it.each([
        ['the PIN matrix', pinMatrixRequest],
        ['the PIN entry on the device', pinEntryOnDevice],
    ])('gives way to %s and comes back once the device is unlocked', async (_, pinPrompt) => {
        const { showOnDevice, disconnectDevice } = await startAddingPassphraseWallet();

        showOnDevice(pinPrompt);
        expect(queryPassphraseInput()).not.toBeInTheDocument();

        showOnDevice(passphraseRequest);
        expect(queryPassphraseInput()).toBeInTheDocument();

        await disconnectDevice();
    });

    it('stays hidden behind the PIN prompt of another call', async () => {
        const { showOnDevice, showForAnotherCall, disconnectDevice } =
            await startAddingPassphraseWallet();

        showForAnotherCall(pinMatrixRequest);
        showOnDevice(passphraseRequest);

        expect(queryPassphraseInput()).not.toBeInTheDocument();

        await disconnectDevice();
    });
});
