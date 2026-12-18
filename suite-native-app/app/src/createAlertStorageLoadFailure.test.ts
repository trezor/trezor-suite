import { createMockDeps } from '@trezor/dependency-injection';

import {
    type AlertStorageLoadFailureDeps,
    createAlertStorageLoadFailure,
} from './createAlertStorageLoadFailure';

const pressAlertButton = (
    showAlert: jest.MockedFunction<AlertStorageLoadFailureDeps['showAlert']>,
    text: string,
) => {
    const buttons = showAlert.mock.calls[0]?.[2] ?? [];

    buttons.find(button => button.text === text)?.onPress?.();
};

describe('createAlertStorageLoadFailure', () => {
    it('hides the splash screen so the alert is visible', () => {
        const deps = createMockDeps<AlertStorageLoadFailureDeps>({
            clearStorage: null,
            reloadApp: null,
            hideSplashScreen: () => Promise.resolve(),
            showAlert: () => {},
        });

        createAlertStorageLoadFailure(deps)();

        expect(deps.hideSplashScreen).toHaveBeenCalledTimes(1);
        expect(deps.showAlert).toHaveBeenCalledTimes(1);
        expect(deps.showAlert).toHaveBeenCalledWith(
            'Unable to load app data',
            expect.any(String),
            expect.any(Array),
        );
    });

    it('restarts the app without clearing storage', () => {
        const deps = createMockDeps<AlertStorageLoadFailureDeps>({
            clearStorage: null,
            reloadApp: () => {},
            hideSplashScreen: () => Promise.resolve(),
            showAlert: () => {},
        });

        createAlertStorageLoadFailure(deps)();
        pressAlertButton(deps.showAlert, 'Restart app');

        expect(deps.reloadApp).toHaveBeenCalledTimes(1);
    });

    it('clears storage that never opened before restarting the app', () => {
        const callOrder: string[] = [];
        const deps = createMockDeps<AlertStorageLoadFailureDeps>({
            clearStorage: () => {
                callOrder.push('clearStorage');
            },
            reloadApp: () => {
                callOrder.push('reloadApp');
            },
            hideSplashScreen: () => Promise.resolve(),
            showAlert: () => {},
        });

        createAlertStorageLoadFailure(deps)();
        pressAlertButton(deps.showAlert, 'Clear app storage');

        expect(deps.clearStorage).toHaveBeenCalledWith({ mmkvInstance: null });
        expect(callOrder).toEqual(['clearStorage', 'reloadApp']);
    });
});
