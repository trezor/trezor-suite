import {
    fetchRemoteConfigJws,
    getConfigCheckInterval,
    getRemoteConfigUrl,
} from '@suite-common/message-system-core';
import { PollingController } from '@suite-common/suite-utils';
import { isCodesignBuild } from '@trezor/env-utils';

import type { Dependencies } from './module';
import { ipcMain } from '../ipcMain';

export const SERVICE_NAME = 'message-system';

type MessageSystemDependencies = {
    mainWindowProxy: Dependencies['mainWindowProxy'];
    store: Pick<Dependencies['store'], 'getTorSettings'>;
};

export const init = ({ mainWindowProxy, store }: MessageSystemDependencies) => {
    const polling = new PollingController();
    const url = getRemoteConfigUrl(isCodesignBuild());
    let pending: Promise<string> | undefined;

    ipcMain.handle('message-system/fetch', ({ sender }) => {
        // A renderer reload can request the config while its previous download is still running.
        pending ??= fetchRemoteConfigJws(url, async (input, { signal }) => {
            const { session } = sender;
            const { running, host, port } = store.getTorSettings();
            if (running && (await session.resolveProxy(input)) !== `SOCKS5 ${host}:${port}`) {
                throw new Error('Tor proxy is not ready');
            }

            return session.fetch(input, {
                signal,
                credentials: 'omit',
                headers: { 'User-Agent': sender.getUserAgent() },
            });
        }).finally(() => {
            pending = undefined;
        });

        return pending;
    });

    // Redux decides whether a download is due from its source and last successful fetch timestamp.
    ipcMain.on('message-system/start-polling', () => {
        polling.stop();
        polling.start(() => {
            mainWindowProxy.getInstance()?.webContents.send('message-system/check');
        }, getConfigCheckInterval(false));
    });

    mainWindowProxy.on('destroy', () => polling.stop());
};
