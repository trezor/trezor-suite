import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { persistentDeviceDataInitialState } from '@suite-common/persistent-device-data';
import { mockConnectDevice, mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { tokenDefinitionsInitialState } from '@suite-common/token-definitions';
import { asNetworkSymbol } from '@suite-common/wallet-config';
import { type DiscoveryStatus } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import TrezorConnect, { UI_REQUEST, UI_REQUESTS, asDeviceUniquePath } from '@trezor/connect';
import { type UiRequestMessage } from '@trezor/connect-common';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { updateDiscoveryMatcher } from './discoveryStateThunks';
import { type RunDiscoveryThunkState } from './discoveryThunks';
import {
    type RunPassphraseWalletAddingDiscoveryThunkDeps,
    runPassphraseWalletAddingDiscoveryThunk,
} from './passphraseWalletThunks';
import { blockchainInitialState } from '../blockchain/blockchainReducer';
import { initialWalletSettingsState } from '../settings/walletSettingsReducer';
import { stellarContractTokensInitialState } from '../token/stellarContractTokensSlice';
import { transactionsInitialState } from '../transactions/transactionsReducer';

jest.mock('@trezor/connect', () => {
    const actual = jest.requireActual('@trezor/connect');

    return {
        ...actual,
        __esModule: true,
        default: { ...actual.default, getDeviceState: jest.fn(), on: jest.fn(), off: jest.fn() },
    };
});

const devicePath = asDeviceUniquePath('device-path');
const device = mockSuiteDevice({ path: devicePath, instance: 1, connected: true });
const enteringPassphrase: DiscoveryStatus = {
    status: 'enter-passphrase',
    isAddingHiddenWallet: true,
    isAddingExistingWallet: true,
};

const createState = (): RunDiscoveryThunkState => ({
    wallet: {
        accounts: [],
        blockchain: blockchainInitialState,
        discovery: { [devicePath]: enteringPassphrase },
        settings: initialWalletSettingsState,
        stellarContractTokens: stellarContractTokensInitialState,
        transactions: transactionsInitialState,
    },
    device: { devices: [device], selectedDevice: device, buttonRequestsByPath: {} },
    persistentDeviceData: persistentDeviceDataInitialState,
    tokenDefinitions: tokenDefinitionsInitialState,
    networks: mockNetworksState([asNetworkSymbol('btc')]),
    notifications: [],
});

const createExtra = (): RunPassphraseWalletAddingDiscoveryThunkDeps => ({
    services: {
        analytics: mockAnalytics<AnalyticsSharedEvents>(),
        getTradedAccountKeys: mockGetTradedAccountKeys(),
        reportSecurityCheck: jest.fn(),
        connectInitUIEventHooks: {},
    },
    thunks: { fetchAndSaveMetadata: jest.fn() },
});

const emitUiRequest = (message: UiRequestMessage) => {
    jest.mocked(TrezorConnect.on).mock.calls.forEach(([event, listener]) => {
        if (event === UI_REQUEST) listener(message);
    });
};

// Runs the add-wallet discovery up to the point where Connect, while reading the device state,
// asks for the passphrase on behalf of the call with `getRequestCallId`.
const runUntilPassphraseRequest = async (
    getRequestCallId: (runCallId: string | undefined) => string | undefined,
) => {
    jest.mocked(TrezorConnect.getDeviceState).mockImplementation(params => {
        emitUiRequest({
            event: UI_REQUEST,
            type: UI_REQUESTS.REQUEST_PASSPHRASE,
            payload: { device: mockConnectDevice({ path: devicePath }) },
            requestId: 'passphrase-request',
            callId: getRequestCallId(params?.callId),
        });

        return Promise.resolve({
            success: false,
            error: { message: 'Device disconnected', code: 'Device_Disconnected' },
        });
    });
    const { actions, dispatch } = createMockDispatch({
        getState: createState,
        extra: createExtra(),
    });

    await dispatch(runPassphraseWalletAddingDiscoveryThunk({ device }));

    return actions;
};

describe('runPassphraseWalletAddingDiscoveryThunk', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('remembers which request the device is waiting on for the passphrase', async () => {
        const actions = await runUntilPassphraseRequest(runCallId => runCallId);

        expect(actions).toContainEqual({
            type: updateDiscoveryMatcher.type,
            payload: {
                status: { ...enteringPassphrase, passphraseRequestId: 'passphrase-request' },
                path: devicePath,
            },
        });
    });

    it('ignores a passphrase request that belongs to another call', async () => {
        const actions = await runUntilPassphraseRequest(() => 'call-of-another-flow');

        expect(actions).not.toContainEqual({
            type: updateDiscoveryMatcher.type,
            payload: {
                status: expect.objectContaining({ passphraseRequestId: 'passphrase-request' }),
                path: devicePath,
            },
        });
    });
});
