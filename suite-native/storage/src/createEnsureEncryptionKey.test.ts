import { Alert, type AppStateStatus } from 'react-native';

import { captureException } from '@sentry/react-native';
import { getRandomBytes } from 'expo-crypto';

import {
    type AppStateDep,
    type SecureStoreDep,
    createEnsureEncryptionKey,
} from './createEnsureEncryptionKey';
import { createMMKVStorage } from './mmkvStorage';

jest.mock('@sentry/react-native', () => ({ captureException: jest.fn() }));
jest.mock('expo-crypto', () => ({ getRandomBytes: jest.fn(() => new Uint8Array(16).fill(1)) }));

const createAppState = (currentState: AppStateStatus): AppStateDep['appState'] => ({
    currentState,
    addEventListener: jest.fn(),
});

const createSecureStore = (
    getItemAsync: SecureStoreDep['secureStore']['getItemAsync'],
): SecureStoreDep['secureStore'] => ({
    getItemAsync,
    setItemAsync: jest.fn(),
});

describe('createEnsureEncryptionKey', () => {
    it('shows the storage alert without replacing the key when the SecureStore reads keep failing', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
        const appState = createAppState('active');
        const secureStore = createSecureStore(
            jest.fn().mockRejectedValue(new Error('Keychain unavailable')),
        );
        const storage = createMMKVStorage({
            ensureEncryptionKey: createEnsureEncryptionKey({ appState, secureStore }),
            appState,
        });

        await expect(storage.getMMKV()).rejects.toThrow('Encryption key is unreadable!');

        expect(secureStore.getItemAsync).toHaveBeenCalledTimes(4);
        expect(getRandomBytes).not.toHaveBeenCalled();
        expect(secureStore.setItemAsync).not.toHaveBeenCalled();
        expect(alertSpy).toHaveBeenCalledTimes(1);
        expect(alertSpy).toHaveBeenCalledWith(
            'Unable to load app data',
            expect.any(String),
            expect.any(Array),
        );
    });

    it('reads the key again, without reporting, after it was unreadable in the background', async () => {
        jest.mocked(captureException).mockClear();
        const secureStore = createSecureStore(
            jest
                .fn()
                .mockRejectedValueOnce(new Error('User interaction is not allowed.'))
                .mockRejectedValueOnce(new Error('User interaction is not allowed.'))
                .mockResolvedValue('stored-key'),
        );
        const ensureEncryptionKey = createEnsureEncryptionKey({
            appState: createAppState('background'),
            secureStore,
        });

        expect(await ensureEncryptionKey()).toBeNull();
        expect(await ensureEncryptionKey()).toBe('stored-key');

        expect(captureException).not.toHaveBeenCalled();
        expect(secureStore.setItemAsync).not.toHaveBeenCalled();
    });
});
