import { systemPreferences } from 'electron';

import { createWinHelloManager } from '@suite/desktop-app-native-bindings';
import { isMacOs, isWindows } from '@trezor/env-utils';
import { serializeError } from '@trezor/utils';

import { ipcMain } from '../ipcMain';
import { type Dependencies } from './module';
import type { ILogger } from '../libs/logger';

const PROMPT_REASON = 'Trezor Suite: validation BIO authentication to access the Suite UI';

type BioAuthValidationResult = { success: true } | { success: false; message: string };

/**
 * Shows the system prompt, which only the main process can. Whether the app is locked, and when it
 * locks again, is up to the renderer, shared with web.
 */
type SystemBioAuth = {
    isAvailable: () => Promise<boolean>;
    validate: (message: string) => Promise<BioAuthValidationResult>;
    dispose: () => void;
};

const toValidationResult = (prompt: Promise<unknown>): Promise<BioAuthValidationResult> =>
    prompt
        .then(() => ({ success: true as const }))
        .catch(error => ({ success: false as const, message: serializeError(error) }));

const createMacBioAuth = (): SystemBioAuth => ({
    isAvailable: () => Promise.resolve(systemPreferences.canPromptTouchID()),
    validate: message => toValidationResult(systemPreferences.promptTouchID(message)),
    dispose: () => {},
});

const createWindowsBioAuth = (logger: ILogger): SystemBioAuth => {
    // Not awaited, so a slow or failing Windows Hello does not hold up the app start.
    const winHelloPromise = Promise.race([
        createWinHelloManager({ resourcesPath: global.resourcesPath, logger }),
        new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('WinHello initialization timeout')), 40_000),
        ),
    ])
        .then(winHello => {
            logger.info('bioAuth', 'WinHelloManager initialized successfully');

            return winHello;
        })
        .catch(error => {
            logger.warn('bioAuth', `WinHelloManager initialization failed: ${error}`);

            return null;
        });

    return {
        isAvailable: async () => {
            const winHello = await winHelloPromise;
            if (!winHello) return false;

            return winHello.isHelloAvailable().catch(error => {
                logger.warn('bioAuth', `Error checking Windows Hello availability: ${error}`);

                return false;
            });
        },
        validate: async message => {
            const winHello = await winHelloPromise;
            if (!winHello) {
                return { success: false, message: 'WinHelloManager is not available' };
            }

            return toValidationResult(winHello.requestHello(message));
        },
        dispose: () => {
            winHelloPromise.then(winHello => winHello?.destroy());
        },
    };
};

const createUnsupportedBioAuth = (): SystemBioAuth => ({
    isAvailable: () => Promise.resolve(false),
    validate: () => Promise.resolve({ success: false, message: 'Unsupported platform' }),
    dispose: () => {},
});

const createSystemBioAuth = (logger: ILogger) => {
    if (isMacOs()) return createMacBioAuth();
    if (isWindows()) return createWindowsBioAuth(logger);

    return createUnsupportedBioAuth();
};

type InitBioAuthModuleParams = {
    store: Dependencies['store'];
    logger: Dependencies['logger'];
};

export const initBioAuthModule = ({ store, logger }: InitBioAuthModuleParams) => {
    let systemBioAuth: SystemBioAuth | undefined;

    const onLoad = () => {
        if (systemBioAuth) return;
        logger.info('bioAuth', `Loading. Enabled in store: ${store.getBioAuthSettings().enabled}`);

        const bioAuth = createSystemBioAuth(logger);
        systemBioAuth = bioAuth;

        ipcMain.handle('bio-auth/is-bio-auth-available', () => bioAuth.isAvailable());

        ipcMain.handle('bio-auth/set-bio-auth-settings', (_, params) => {
            store.setBioAuthSettings(params);
        });

        ipcMain.handle('bio-auth/get-bio-auth-settings', () => ({
            enabled: false,
            ...store.getBioAuthSettings(),
        }));

        ipcMain.handle('bio-auth/validate-bio-auth', (_, params) =>
            bioAuth.validate(params.message || PROMPT_REASON),
        );
    };

    const onQuit = () => {
        logger.info('bioAuth', 'Stopping (app quit)');
        systemBioAuth?.dispose();
        systemBioAuth = undefined;
    };

    return { onLoad, onQuit };
};
