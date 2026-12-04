import { app } from 'electron';

import { isCodesignBuild } from '@trezor/env-utils';

import { ipcMain } from '../ipcMain';
import type { ModuleInit } from './module';
import { Store } from '../libs/store';

export const SERVICE_NAME = 'debug';

export const init: ModuleInit = () => {
    const store = Store.getStore();

    ipcMain.on('debug/set-mode', (_, isDebugModeActive) => {
        // A signed build must not turn on the debug UI (and with it DevTools) from the renderer.
        if (app.isPackaged && isCodesignBuild()) {
            return;
        }

        store.setIsDebugModeActive(isDebugModeActive === true);
    });
};
