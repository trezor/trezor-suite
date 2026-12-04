import { systemPreferences } from 'electron';

import { createWinHelloManager } from '@suite/desktop-app-native-bindings';
import { serializeError } from '@trezor/utils';

import type { ILogger } from './logger';

const WIN_HELLO_INIT_TIMEOUT_MS = 40_000;

export type SystemBioAuthValidationResult = { success: true } | { success: false; message: string };

/**
 * Shows the system biometric prompt, which only the main process can. Whether the app is locked,
 * and when it locks again, is up to the renderer, shared with web.
 * @serviceContract
 */
export type SystemBioAuth = {
    isAvailable: () => Promise<boolean>;
    validate: (message: string) => Promise<SystemBioAuthValidationResult>;
    dispose: () => void;
};

const toValidationResult = (prompt: Promise<unknown>): Promise<SystemBioAuthValidationResult> =>
    prompt
        .then(() => ({ success: true as const }))
        .catch(error => ({ success: false as const, message: serializeError(error) }));

export const createMacSystemBioAuth = (): SystemBioAuth => ({
    isAvailable: () => Promise.resolve(systemPreferences.canPromptTouchID()),
    validate: message => toValidationResult(systemPreferences.promptTouchID(message)),
    dispose: () => {},
});

export type WindowsSystemBioAuthDeps = {
    logger: ILogger;
    resourcesPath: string;
};

export const createWindowsSystemBioAuth = (deps: WindowsSystemBioAuthDeps): SystemBioAuth => {
    let winHelloPromise:
        Promise<Awaited<ReturnType<typeof createWinHelloManager>> | null> | undefined;

    // Started on the first use, so a slow or failing Windows Hello does not hold up the app start.
    const getWinHello = () => {
        winHelloPromise ??= Promise.race([
            createWinHelloManager({ resourcesPath: deps.resourcesPath, logger: deps.logger }),
            new Promise<never>((_, reject) =>
                setTimeout(
                    () => reject(new Error('WinHello initialization timeout')),
                    WIN_HELLO_INIT_TIMEOUT_MS,
                ),
            ),
        ])
            .then(winHello => {
                deps.logger.info('bioAuth', 'WinHelloManager initialized successfully');

                return winHello;
            })
            .catch(error => {
                deps.logger.warn('bioAuth', `WinHelloManager initialization failed: ${error}`);

                return null;
            });

        return winHelloPromise;
    };

    return {
        isAvailable: async () => {
            const winHello = await getWinHello();
            if (!winHello) return false;

            return winHello.isHelloAvailable().catch(error => {
                deps.logger.warn('bioAuth', `Error checking Windows Hello availability: ${error}`);

                return false;
            });
        },
        validate: async message => {
            const winHello = await getWinHello();
            if (!winHello) {
                return { success: false, message: 'WinHelloManager is not available' };
            }

            return toValidationResult(winHello.requestHello(message));
        },
        dispose: () => {
            winHelloPromise?.then(winHello => winHello?.destroy());
        },
    };
};

export const createUnsupportedSystemBioAuth = (): SystemBioAuth => ({
    isAvailable: () => Promise.resolve(false),
    validate: () => Promise.resolve({ success: false, message: 'Unsupported platform' }),
    dispose: () => {},
});
