import { type MessageBoxOptions, dialog } from 'electron';

import { ipcMain } from '../ipcMain';
import type { ModuleInit } from './module';
import * as userData from '../libs/user-data';

export const SERVICE_NAME = 'user-data';

// Wiping removes every file of the app, so the main process asks the user itself before doing it.
const WIPE_CONFIRMATION: MessageBoxOptions = {
    type: 'warning',
    message: 'Wipe all Trezor Suite data?',
    detail: 'This removes all your app data, including locally saved labels, and restarts the application.',
    buttons: ['Cancel', 'Wipe data'],
    defaultId: 0,
    cancelId: 0,
};

// The renderer opens only the user data root and its logs.
const OPENABLE_DIRECTORIES = ['', '/logs'];

export const init: ModuleInit = ({ mainWindowProxy, logger }) => {
    ipcMain.handle('user-data/clear', async () => {
        const mainWindow = mainWindowProxy.getInstance();
        const { response } = mainWindow
            ? await dialog.showMessageBox(mainWindow, WIPE_CONFIRMATION)
            : await dialog.showMessageBox(WIPE_CONFIRMATION);
        if (response !== 1) {
            logger.info(SERVICE_NAME, `Clearing user-data cancelled.`);

            return { success: false, error: 'Wiping app data was cancelled' };
        }
        logger.info(SERVICE_NAME, `Clearing user-data.`);

        return userData.clearAppData({ logger });
    });

    ipcMain.handle('user-data/open', (_, directory = '') => {
        if (!OPENABLE_DIRECTORIES.includes(directory)) {
            return { success: false, error: `Opening user-data${directory} is not allowed` };
        }
        logger.info(SERVICE_NAME, `Opening user-data${directory} folder.`);

        return userData.open({ directory, logger });
    });

    const onLoad = () => userData.getInfo();

    return { onLoad };
};
