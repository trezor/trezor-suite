import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { persistentDeviceDataInitialState } from '@suite-common/persistent-device-data';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { tokenDefinitionsInitialState } from '@suite-common/token-definitions';
import {
    type Account,
    type DiscoveryStatus,
    type DiscoveryTrigger,
} from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { type StaticSessionId, asDeviceUniquePath } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { createDeferred } from '@trezor/utils';

import {
    type ActivateNetworkWithDiscoveryThunkDeps,
    type ActivateNetworkWithDiscoveryThunkState,
    activateNetworkWithDiscoveryThunk,
} from './activateNetworkWithDiscoveryThunk';
import { discoveryActions } from './discoveryActions';
import { updateDiscoveryMatcher, updateDiscoveryThunk } from './discoveryStateThunks';
import { blockchainInitialState } from '../blockchain/blockchainReducer';
import { initialWalletSettingsState } from '../settings/walletSettingsReducer';
import { stellarContractTokensInitialState } from '../token/stellarContractTokensSlice';
import { transactionsInitialState } from '../transactions/transactionsReducer';

type ChangeCoinVisibilityParams = {
    symbol: NetworkSymbol;
    shouldBeVisible: boolean;
};

type RunAdditionalDiscoveryParams = {
    staticSessionId: StaticSessionId;
    trigger: DiscoveryTrigger;
};

const mockChangeCoinVisibility = jest.fn<Promise<void>, [ChangeCoinVisibilityParams]>();
const mockRunAdditionalDiscovery = jest.fn<Promise<void>, [RunAdditionalDiscoveryParams]>();
const mockCancelDiscovery = jest.fn<void, [TrezorDevice]>();

jest.mock('../settings/walletSettingsThunks', () => {
    const actualModule = jest.requireActual('../settings/walletSettingsThunks');
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        ...actualModule,
        changeCoinVisibilityThunk: createThunk(
            '@test/changeCoinVisibility',
            (params: ChangeCoinVisibilityParams) => mockChangeCoinVisibility(params),
        ),
    };
});

jest.mock('./discoveryThunks', () => {
    const actualModule = jest.requireActual('./discoveryThunks');
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        ...actualModule,
        runAdditionalDiscoveryThunk: createThunk(
            '@test/runAdditionalDiscovery',
            (params: RunAdditionalDiscoveryParams) => mockRunAdditionalDiscovery(params),
        ),
        cancelDiscoveryThunk: createThunk('@test/cancelDiscovery', (device: TrezorDevice) =>
            mockCancelDiscovery(device),
        ),
    };
});

const devicePath = asDeviceUniquePath('device-path');
const staticSessionId: StaticSessionId = 'wallet@device:0';
const networkSymbol = asNetworkSymbol('eth');

const createDevice = (): TrezorDevice =>
    mockSuiteDevice({
        path: devicePath,
        state: { staticSessionId },
        connected: true,
        available: true,
    });

type CreateStateParams = {
    accounts?: Account[];
    enabledNetworks?: NetworkSymbol[];
    device?: TrezorDevice;
};

const createState = ({
    accounts = [],
    enabledNetworks = [],
    device = createDevice(),
}: CreateStateParams = {}): ActivateNetworkWithDiscoveryThunkState => ({
    wallet: {
        accounts,
        blockchain: blockchainInitialState,
        discovery: {},
        settings: { ...initialWalletSettingsState, enabledNetworks },
        stellarContractTokens: stellarContractTokensInitialState,
        transactions: transactionsInitialState,
    },
    device: {
        devices: [device],
        selectedDevice: device,
        buttonRequestsByPath: {},
    },
    persistentDeviceData: persistentDeviceDataInitialState,
    tokenDefinitions: tokenDefinitionsInitialState,
    networks: mockNetworksState([networkSymbol]),
    notifications: [],
});

const createExtra = (): ActivateNetworkWithDiscoveryThunkDeps => ({
    services: {
        analytics: mockAnalytics<AnalyticsSharedEvents>(),
        getTradedAccountKeys: mockGetTradedAccountKeys(),
        reportSecurityCheck: jest.fn(),
    },
});

const runThunk = async (state: ActivateNetworkWithDiscoveryThunkState) => {
    const getState = () => state;
    const extra = createExtra();
    const { actions, dispatch } = createMockDispatch({ getState, extra });
    const result = await dispatch(
        activateNetworkWithDiscoveryThunk({ devicePath, staticSessionId, networkSymbol }),
    ).unwrap();

    return { actions, result };
};

describe(activateNetworkWithDiscoveryThunk.name, () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockChangeCoinVisibility.mockResolvedValue();
    });

    it('enables the network, completes discovery and counts visible accounts', async () => {
        const state = createState();
        mockRunAdditionalDiscovery.mockImplementation(() => {
            state.wallet.accounts = [
                mockWalletAccount({
                    descriptor: asAccountDescriptor('visibleAccount'),
                    deviceState: staticSessionId,
                    symbol: networkSymbol,
                    visible: true,
                }),
                mockWalletAccount({
                    descriptor: asAccountDescriptor('hiddenAccount'),
                    deviceState: staticSessionId,
                    symbol: networkSymbol,
                    visible: false,
                }),
            ];
            state.wallet.discovery[devicePath] = { status: 'complete' };

            return Promise.resolve();
        });

        const { actions, result } = await runThunk(state);

        expect(result).toEqual({ success: true, payload: { discoveredAccountCount: 1 } });
        expect(mockChangeCoinVisibility).toHaveBeenCalledTimes(1);
        expect(mockChangeCoinVisibility).toHaveBeenCalledWith({
            symbol: networkSymbol,
            shouldBeVisible: true,
        });
        expect(mockRunAdditionalDiscovery).toHaveBeenCalledWith({
            staticSessionId,
            trigger: 'add-account',
        });
        expect(actions).toContainEqual(
            discoveryActions.startDiscovery(devicePath, {
                trigger: 'add-account',
                isAddingHiddenWallet: false,
                isAddingExistingWallet: false,
            }),
        );
    });

    it('marks the final status of a run that already failed as silent while rolling back', async () => {
        const state = createState();
        const failedDiscovery: DiscoveryStatus = {
            status: 'failed',
            error: 'Backend disconnected',
            errorCode: 'Backend_Disconnected',
        };
        mockRunAdditionalDiscovery.mockImplementation(() => {
            state.wallet.discovery[devicePath] = failedDiscovery;

            return Promise.resolve();
        });

        const { actions, result } = await runThunk(state);

        expect(result).toEqual({
            success: false,
            error: { message: 'Backend disconnected', wasCancelled: false },
        });
        expect(actions).toContainEqual(
            expect.objectContaining({
                type: updateDiscoveryThunk.pending.type,
                meta: expect.objectContaining({
                    arg: { status: failedDiscovery, path: devicePath, isSilent: true },
                }),
            }),
        );
    });

    it('reports the failure of a rejected discovery with its error code', async () => {
        const state = createState({ enabledNetworks: [networkSymbol] });
        mockRunAdditionalDiscovery.mockImplementation(() => {
            state.wallet.discovery[devicePath] = { status: 'progress', total: 1, progress: 0 };

            return Promise.reject(
                Object.assign(new Error('Device disconnected'), { code: 'Device_Disconnected' }),
            );
        });

        const { actions, result } = await runThunk(state);

        expect(result).toEqual({
            success: false,
            error: { message: 'Device disconnected', wasCancelled: false },
        });
        expect(actions).toContainEqual({
            type: updateDiscoveryMatcher.type,
            payload: {
                status: {
                    status: 'failed',
                    error: 'Device disconnected',
                    errorCode: 'Device_Disconnected',
                },
                path: devicePath,
            },
        });
    });

    it('restores network visibility when activation fails', async () => {
        const state = createState();
        mockChangeCoinVisibility.mockImplementation(({ shouldBeVisible }) => {
            if (shouldBeVisible) {
                return Promise.reject(new Error('Network activation failed'));
            }

            return Promise.resolve();
        });

        const { actions, result } = await runThunk(state);

        expect(result).toEqual({
            success: false,
            error: {
                message: 'Network activation failed',
                wasCancelled: false,
            },
        });
        expect(mockChangeCoinVisibility.mock.calls).toEqual([
            [{ symbol: networkSymbol, shouldBeVisible: true }],
            [{ symbol: networkSymbol, shouldBeVisible: false }],
        ]);
        expect(actions).toContainEqual({
            type: updateDiscoveryMatcher.type,
            payload: {
                status: {
                    status: 'failed',
                    error: 'Network activation failed',
                    errorCode: 'Failure_UnknownCode',
                },
                path: devicePath,
            },
        });
        expect(mockRunAdditionalDiscovery).not.toHaveBeenCalled();
    });

    it('cancels discovery and restores network visibility when aborted', async () => {
        const state = createState();
        const discoveryStarted = createDeferred<void>();
        const rollbackComplete = createDeferred<void>();

        mockRunAdditionalDiscovery.mockImplementation(() => {
            discoveryStarted.resolve();

            return new Promise(() => {});
        });
        mockChangeCoinVisibility.mockImplementation(({ shouldBeVisible }) => {
            if (!shouldBeVisible) {
                rollbackComplete.resolve();
            }

            return Promise.resolve();
        });

        const getState = () => state;
        const extra = createExtra();
        const { dispatch } = createMockDispatch({ getState, extra });
        const activationPromise = dispatch(
            activateNetworkWithDiscoveryThunk({ devicePath, staticSessionId, networkSymbol }),
        );

        await discoveryStarted.promise;
        activationPromise.abort();
        const result = await activationPromise;
        await rollbackComplete.promise;

        expect(activateNetworkWithDiscoveryThunk.rejected.match(result)).toBe(true);
        expect(result).toEqual(
            expect.objectContaining({ meta: expect.objectContaining({ aborted: true }) }),
        );
        expect(mockCancelDiscovery).toHaveBeenCalledWith(state.device.devices[0]);
        expect(mockChangeCoinVisibility.mock.calls).toEqual([
            [{ symbol: networkSymbol, shouldBeVisible: true }],
            [{ symbol: networkSymbol, shouldBeVisible: false }],
        ]);
    });

    it('waits for network activation to settle before rolling it back when aborted', async () => {
        const state = createState();
        const activationComplete = createDeferred<void>();
        const rollbackComplete = createDeferred<void>();

        mockChangeCoinVisibility.mockImplementation(({ shouldBeVisible }) => {
            if (shouldBeVisible) {
                return activationComplete.promise;
            }

            rollbackComplete.resolve();

            return Promise.resolve();
        });

        const getState = () => state;
        const extra = createExtra();
        const { dispatch } = createMockDispatch({ getState, extra });
        const activationPromise = dispatch(
            activateNetworkWithDiscoveryThunk({ devicePath, staticSessionId, networkSymbol }),
        );

        activationPromise.abort();
        expect(mockChangeCoinVisibility).toHaveBeenCalledTimes(1);

        activationComplete.resolve();
        const result = await activationPromise;
        await rollbackComplete.promise;

        expect(activateNetworkWithDiscoveryThunk.rejected.match(result)).toBe(true);
        expect(mockRunAdditionalDiscovery).not.toHaveBeenCalled();
        expect(mockChangeCoinVisibility.mock.calls).toEqual([
            [{ symbol: networkSymbol, shouldBeVisible: true }],
            [{ symbol: networkSymbol, shouldBeVisible: false }],
        ]);
    });
});
