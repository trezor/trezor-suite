import { notificationsActions } from '@suite-common/toast-notifications';
import { type IpcResponse, bluetoothIpc } from '@trezor/transport-bluetooth';
import { createDeferred } from '@trezor/utils';

import { createBluetoothInit } from './createBluetoothInit';
import { type BluetoothInitStatus, setBluetoothInitStatus } from './desktopBluetoothReducer';

jest.mock('@trezor/transport-bluetooth', () => ({
    bluetoothIpc: {
        init: jest.fn(),
        getInfo: jest.fn(),
    },
}));

const failure: IpcResponse = {
    success: false,
    error: { message: 'test', code: 'Bluetooth_Error' },
};

const toastActions = (dispatch: jest.Mock) =>
    dispatch.mock.calls
        .map(([action]) => action)
        .filter(action => action?.type === notificationsActions.addToast.type);

const setup = () => {
    const dispatch = jest.fn();
    // `init` latches on the status it reads back from the store, so mirror what the reducer would
    // hold after the dispatches made so far.
    const getInitStatus = (): BluetoothInitStatus => {
        const statusActions = dispatch.mock.calls
            .map(([action]) => action)
            .filter(setBluetoothInitStatus.match);

        return statusActions[statusActions.length - 1]?.payload ?? 'initializing';
    };
    const deps = {
        dispatch,
        getInitStatus,
        getKnownDevices: () => [],
        setupBluetoothListeners: jest.fn(),
        setupBluetoothAutoReconnect: jest.fn(() => Promise.resolve()),
    };

    return { deps, dispatch, init: createBluetoothInit(deps) };
};

describe('createBluetoothInit', () => {
    beforeEach(() => {
        jest.mocked(bluetoothIpc.init).mockReset();
        jest.mocked(bluetoothIpc.getInfo).mockReset();
        jest.mocked(bluetoothIpc.getInfo).mockResolvedValue({
            success: true,
            payload: { state: 'enabled', api_version: '', build: '', adapter_info: '' },
        });
    });

    it('marks the helper ready and wires the listeners on success', async () => {
        jest.mocked(bluetoothIpc.init).mockResolvedValue({ success: true });
        const { deps, dispatch, init } = setup();

        await init();

        expect(dispatch).toHaveBeenCalledWith(setBluetoothInitStatus('ready'));
        expect(deps.setupBluetoothListeners).toHaveBeenCalledTimes(1);
        expect(deps.setupBluetoothAutoReconnect).toHaveBeenCalledTimes(1);
    });

    it('runs the helper only once after a successful start', async () => {
        jest.mocked(bluetoothIpc.init).mockResolvedValue({ success: true });
        const { init } = setup();

        await init();
        await init();

        expect(bluetoothIpc.init).toHaveBeenCalledTimes(1);
    });

    it('shares one attempt between concurrent callers', async () => {
        const deferred = createDeferred<IpcResponse>();
        jest.mocked(bluetoothIpc.init).mockReturnValue(deferred.promise);
        const { init } = setup();

        const first = init();
        const second = init();
        deferred.resolve({ success: true });
        await Promise.all([first, second]);

        expect(bluetoothIpc.init).toHaveBeenCalledTimes(1);
    });

    it('marks the helper failed when the start is unsuccessful, without a toast', async () => {
        jest.mocked(bluetoothIpc.init).mockResolvedValue(failure);
        const { dispatch, init } = setup();

        await init();

        expect(dispatch).toHaveBeenCalledWith(setBluetoothInitStatus('failed'));
        // The connect modal renders the failed state with a retry, so the service adds no toast.
        expect(toastActions(dispatch)).toHaveLength(0);
    });

    it('retries after a failed start', async () => {
        jest.mocked(bluetoothIpc.init)
            .mockResolvedValueOnce(failure)
            .mockResolvedValueOnce({ success: true });
        const { dispatch, init } = setup();

        await init();

        expect(dispatch).toHaveBeenCalledWith(setBluetoothInitStatus('failed'));

        await init();

        expect(bluetoothIpc.init).toHaveBeenCalledTimes(2);
        expect(dispatch).toHaveBeenCalledWith(setBluetoothInitStatus('ready'));
    });

    it('resolves and marks the helper failed when the ipc call rejects, then retries', async () => {
        const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
        jest.mocked(bluetoothIpc.init)
            .mockRejectedValueOnce(new Error('spawn failed'))
            .mockResolvedValueOnce({ success: true });
        const { dispatch, init } = setup();

        await expect(init()).resolves.toBeUndefined();

        expect(dispatch).toHaveBeenCalledWith(setBluetoothInitStatus('failed'));
        expect(consoleError).toHaveBeenCalled();

        await init();

        expect(bluetoothIpc.init).toHaveBeenCalledTimes(2);
        expect(dispatch).toHaveBeenCalledWith(setBluetoothInitStatus('ready'));

        consoleError.mockRestore();
    });
});
