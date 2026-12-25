import { combineReducers } from '@reduxjs/toolkit';

import { type AnalyticsDep, type AnalyticsSharedEvents } from '@suite-common/analytics';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account, type AccountFailureSpecific } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { type StaticSessionId, asDeviceUniquePath } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { discoveryActions } from './discoveryActions';
import { prepareDiscoveryReducer } from './discoveryReducer';
import { selectDiscoveryByDevicePath } from './discoverySelectors';
import {
    type UpdateDiscoveryThunkState,
    deleteDiscoveryThunk,
    updateDiscoveryThunk,
} from './discoveryStateThunks';

const devicePath = asDeviceUniquePath('device-path');
const walletState: StaticSessionId = 'standard@deviceid:1';
const otherWalletState: StaticSessionId = 'standard@deviceid:2';
const analytics = mockAnalytics<AnalyticsSharedEvents>();
const discoveryReducer = prepareDiscoveryReducer(undefined);

const failedAccount = (
    symbol: 'btc' | 'sol',
    failure: AccountFailureSpecific,
    deviceState = walletState,
) => mockWalletAccount({ symbol: asNetworkSymbol(symbol), deviceState }, undefined, failure);

const initStore = (accounts: Account[] = []) =>
    createTestCompositionRoot<WithServices<AnalyticsDep>, UpdateDiscoveryThunkState>({
        services: () => ({ analytics }),
        reducer: {
            wallet: combineReducers({
                discovery: discoveryReducer,
                accounts: (state: Account[] = accounts) => state,
            }),
        },
    }).services.store;

beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: 0 });
});

afterEach(() => {
    jest.useRealTimers();
});

describe('discovery state thunks', () => {
    it('reports the outcome of a run together with its trigger', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'device-connect' }));
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'progress', total: 2, progress: 1 },
                path: devicePath,
            }),
        );
        store.dispatch(updateDiscoveryThunk({ status: { status: 'complete' }, path: devicePath }));

        expect(analytics.report).toHaveBeenCalledTimes(1);
        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: { outcome: 'complete', trigger: 'device-connect', durationMs: 0 },
        });
    });

    it('reports a run that completed with an account it could not load as failed', () => {
        const store = initStore([
            failedAccount('sol', {
                failed: true,
                error: 'All backends are down',
                errorCode: 'blockchain_link/connect',
            }),
        ]);

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'device-connect' }));
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'complete' },
                path: devicePath,
                staticSessionId: walletState,
            }),
        );

        expect(store.getState().wallet.discovery[devicePath]).toMatchObject({
            status: 'complete',
        });
        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: {
                outcome: 'failed',
                trigger: 'device-connect',
                durationMs: 0,
                errorCode: 'Backend_Error',
            },
        });
    });

    it('ignores an account of another wallet that failed to load', () => {
        const store = initStore([
            failedAccount(
                'sol',
                {
                    failed: true,
                    error: 'All backends are down',
                    errorCode: 'blockchain_link/connect',
                },
                otherWalletState,
            ),
        ]);

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'device-connect' }));
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'complete' },
                path: devicePath,
                staticSessionId: walletState,
            }),
        );

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: { outcome: 'complete', trigger: 'device-connect', durationMs: 0 },
        });
    });

    it('reports the code of the failed account that carries one', () => {
        const store = initStore([
            failedAccount('btc', { failed: true, error: 'Network request failed' }),
            failedAccount('sol', {
                failed: true,
                error: 'Device disconnected',
                errorCode: 'Device_Disconnected',
            }),
        ]);

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'device-connect' }));
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'complete' },
                path: devicePath,
                staticSessionId: walletState,
            }),
        );

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: {
                outcome: 'failed',
                trigger: 'device-connect',
                durationMs: 0,
                errorCode: 'Device_Disconnected',
            },
        });
    });

    it('reports a failure with its error code and without the error message', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'retry' }));
        store.dispatch(
            updateDiscoveryThunk({
                status: {
                    status: 'failed',
                    error: 'Backend disconnected: xpub6abc',
                    errorCode: 'Backend_Disconnected',
                },
                path: devicePath,
            }),
        );

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: {
                outcome: 'failed',
                trigger: 'retry',
                durationMs: 0,
                errorCode: 'Backend_Disconnected',
            },
        });
    });

    it('falls back to the unknown error code when a failure carries none', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'retry' }));
        store.dispatch(
            updateDiscoveryThunk({ status: { status: 'failed', error: 'oops' }, path: devicePath }),
        );

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: {
                outcome: 'failed',
                trigger: 'retry',
                durationMs: 0,
                errorCode: 'Failure_UnknownCode',
            },
        });
    });

    it('reports an error code outside the known Connect and firmware codes as unknown', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'retry' }));
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'failed', error: 'socket hang up', errorCode: 'ECONNRESET' },
                path: devicePath,
            }),
        );

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: {
                outcome: 'failed',
                trigger: 'retry',
                durationMs: 0,
                errorCode: 'Failure_UnknownCode',
            },
        });
    });

    it.each(['Failure_ActionCancelled', 'Failure_PinCancelled'])(
        'reports a failure cancelled on the device (%s) as cancelled, without an error code',
        errorCode => {
            const store = initStore();

            store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'add-wallet' }));
            store.dispatch(
                updateDiscoveryThunk({
                    status: { status: 'failed', error: 'Cancelled', errorCode },
                    path: devicePath,
                }),
            );

            expect(analytics.report).toHaveBeenCalledWith({
                type: 'accounts/discovery-result',
                payload: { outcome: 'cancelled', trigger: 'add-wallet', durationMs: 0 },
            });
        },
    );

    it('reports a failure from a cancel of every Connect call as failed with its code', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'add-wallet' }));
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'failed', error: 'tx-timeout', errorCode: 'Method_Cancel' },
                path: devicePath,
            }),
        );

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: {
                outcome: 'failed',
                trigger: 'add-wallet',
                durationMs: 0,
                errorCode: 'Method_Cancel',
            },
        });
    });

    it('reports only the first outcome of a run', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'add-wallet' }));
        store.dispatch(
            updateDiscoveryThunk({ status: { status: 'passphrase-mismatch' }, path: devicePath }),
        );
        store.dispatch(updateDiscoveryThunk({ status: { status: 'cancelled' }, path: devicePath }));

        expect(analytics.report).toHaveBeenCalledTimes(1);
        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: { outcome: 'passphrase-mismatch', trigger: 'add-wallet', durationMs: 0 },
        });
    });

    it('reports every run separately', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'device-connect' }));
        store.dispatch(updateDiscoveryThunk({ status: { status: 'complete' }, path: devicePath }));
        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'coin-toggle' }));
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'failed', error: 'offline', errorCode: 'Transport_Missing' },
                path: devicePath,
            }),
        );

        expect(analytics.report).toHaveBeenCalledTimes(2);
        expect(analytics.report).toHaveBeenNthCalledWith(1, {
            type: 'accounts/discovery-result',
            payload: { outcome: 'complete', trigger: 'device-connect', durationMs: 0 },
        });
        expect(analytics.report).toHaveBeenNthCalledWith(2, {
            type: 'accounts/discovery-result',
            payload: {
                outcome: 'failed',
                trigger: 'coin-toggle',
                durationMs: 0,
                errorCode: 'Transport_Missing',
            },
        });
    });

    it('does not report a silent outcome, such as a cancel that restarts the run', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'add-wallet' }));
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'cancelled' },
                path: devicePath,
                isSilent: true,
            }),
        );
        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'add-wallet' }));
        store.dispatch(updateDiscoveryThunk({ status: { status: 'complete' }, path: devicePath }));

        expect(analytics.report).toHaveBeenCalledTimes(1);
        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: { outcome: 'complete', trigger: 'add-wallet', durationMs: 0 },
        });
    });

    it('reports a run that is deleted before it ends as cancelled', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'device-switch' }));
        store.dispatch(deleteDiscoveryThunk(devicePath));

        expect(analytics.report).toHaveBeenCalledTimes(1);
        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: { outcome: 'cancelled', trigger: 'device-switch', durationMs: 0 },
        });
    });

    it('does not report the deletion of a run that has already ended', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'device-connect' }));
        store.dispatch(updateDiscoveryThunk({ status: { status: 'complete' }, path: devicePath }));
        store.dispatch(deleteDiscoveryThunk(devicePath));

        expect(analytics.report).toHaveBeenCalledTimes(1);
        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: { outcome: 'complete', trigger: 'device-connect', durationMs: 0 },
        });
    });

    it.each([
        { status: 'passphrase-mismatch' as const },
        {
            status: 'passphrase-duplicate' as const,
            duplicateDeviceStaticSessionId: 'wallet@device:1' as const,
        },
    ])('does not report the deletion of a run that ended as $status', status => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'add-wallet' }));
        store.dispatch(updateDiscoveryThunk({ status, path: devicePath }));
        store.dispatch(deleteDiscoveryThunk(devicePath));

        expect(analytics.report).toHaveBeenCalledTimes(1);
        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: { outcome: status.status, trigger: 'add-wallet', durationMs: 0 },
        });
    });

    it('reports the time from the start of loading accounts to the outcome', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'device-connect' }));
        jest.setSystemTime(5_000);
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'progress', total: Infinity, progress: 0 },
                path: devicePath,
            }),
        );
        jest.setSystemTime(6_000);
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'progress', total: 2, progress: 1 },
                path: devicePath,
            }),
        );
        jest.setSystemTime(8_000);
        store.dispatch(updateDiscoveryThunk({ status: { status: 'complete' }, path: devicePath }));

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: { outcome: 'complete', trigger: 'device-connect', durationMs: 3_000 },
        });
    });

    it('leaves out entering the passphrase before accounts start loading', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'add-wallet' }));
        store.dispatch(
            updateDiscoveryThunk({ status: { status: 'enter-passphrase' }, path: devicePath }),
        );
        jest.setSystemTime(20_000);
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'progress', total: Infinity, progress: 0 },
                path: devicePath,
            }),
        );
        jest.setSystemTime(21_500);
        store.dispatch(updateDiscoveryThunk({ status: { status: 'complete' }, path: devicePath }));

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: { outcome: 'complete', trigger: 'add-wallet', durationMs: 1_500 },
        });
    });

    it.each([
        { outcome: { status: 'complete' as const } },
        { outcome: { status: 'passphrase-mismatch' as const } },
    ])(
        'leaves out confirming an empty passphrase from a run ending as $outcome.status',
        ({ outcome }) => {
            const store = initStore();

            store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'add-wallet' }));
            jest.setSystemTime(1_000);
            store.dispatch(
                updateDiscoveryThunk({
                    status: { status: 'progress', total: Infinity, progress: 0 },
                    path: devicePath,
                }),
            );
            jest.setSystemTime(3_000);
            store.dispatch(
                updateDiscoveryThunk({
                    status: { status: 'confirm-empty-passphrase' },
                    path: devicePath,
                }),
            );
            jest.setSystemTime(10_000);
            store.dispatch(
                updateDiscoveryThunk({
                    status: {
                        ...selectDiscoveryByDevicePath(store.getState(), devicePath)!,
                        passphraseSubmitted: true,
                    },
                    path: devicePath,
                }),
            );
            jest.setSystemTime(12_000);
            store.dispatch(updateDiscoveryThunk({ status: outcome, path: devicePath }));

            expect(analytics.report).toHaveBeenCalledWith({
                type: 'accounts/discovery-result',
                payload: { outcome: outcome.status, trigger: 'add-wallet', durationMs: 2_000 },
            });
        },
    );

    it('reports 0 for a run that ends before accounts start loading', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'add-wallet' }));
        store.dispatch(
            updateDiscoveryThunk({ status: { status: 'enter-passphrase' }, path: devicePath }),
        );
        jest.setSystemTime(15_000);
        store.dispatch(
            updateDiscoveryThunk({
                status: {
                    status: 'passphrase-duplicate',
                    duplicateDeviceStaticSessionId: 'wallet@device:1',
                },
                path: devicePath,
            }),
        );

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: { outcome: 'passphrase-duplicate', trigger: 'add-wallet', durationMs: 0 },
        });
    });

    it('reports the loading time of a run that is deleted while it loads', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'device-switch' }));
        jest.setSystemTime(1_000);
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'progress', total: Infinity, progress: 0 },
                path: devicePath,
            }),
        );
        jest.setSystemTime(1_750);
        store.dispatch(deleteDiscoveryThunk(devicePath));

        expect(analytics.report).toHaveBeenCalledWith({
            type: 'accounts/discovery-result',
            payload: { outcome: 'cancelled', trigger: 'device-switch', durationMs: 750 },
        });
    });

    it('measures every run from its own start of loading', () => {
        const store = initStore();

        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'device-connect' }));
        store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'progress', total: Infinity, progress: 0 },
                path: devicePath,
            }),
        );
        jest.setSystemTime(4_000);
        store.dispatch(updateDiscoveryThunk({ status: { status: 'complete' }, path: devicePath }));
        store.dispatch(discoveryActions.startDiscovery(devicePath, { trigger: 'coin-toggle' }));
        jest.setSystemTime(5_000);
        store.dispatch(updateDiscoveryThunk({ status: { status: 'cancelled' }, path: devicePath }));

        expect(analytics.report).toHaveBeenNthCalledWith(2, {
            type: 'accounts/discovery-result',
            payload: { outcome: 'cancelled', trigger: 'coin-toggle', durationMs: 0 },
        });
    });

    it('ignores an outcome for a device without a started run', () => {
        const store = initStore();

        store.dispatch(updateDiscoveryThunk({ status: { status: 'cancelled' }, path: devicePath }));

        expect(analytics.report).not.toHaveBeenCalled();
    });
});
