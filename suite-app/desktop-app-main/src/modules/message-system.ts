import type { Session } from 'electron';

// eslint-disable-next-line local-rules/no-package-deep-imports -- Only the generated data belongs in main. The public entry point loads React and Redux.
import { jws } from '@suite-common/message-system/files/config.v1';
import {
    createMessageSystemService,
    fetchRemoteConfigJws,
    getRemoteConfigUrl,
    verifyConfigJws,
} from '@suite-common/message-system-core';
import { getCommitHash, getSuiteVersion, isCodesignBuild } from '@trezor/env-utils';

import type { Dependencies } from './module';
import { ipcMain } from '../ipcMain';
import { isValidContext, isValidIntent, readPreferences } from '../libs/messageSystemInput';
import { hasSwitch } from '../libs/process-switches';
import { verifyMessageSystemJws } from '../libs/verifyMessageSystemJws';

const getDesktopOs = () => {
    if (process.platform === 'darwin') return 'macos';
    if (process.platform === 'win32') return 'windows';

    return 'linux';
};

type MessageDependencies = {
    mainWindowProxy: Dependencies['mainWindowProxy'];
    store: Pick<
        Dependencies['store'],
        'getTorSettings' | 'getMessageSystem' | 'saveMessageSystem' | 'resetMessageSystem'
    >;
    session: Pick<Session, 'fetch' | 'resolveProxy' | 'getUserAgent'>;
    startTor: () => Promise<void>;
    onCheckError: () => void;
};

export const initMessageSystem = ({
    store,
    mainWindowProxy,
    session,
    startTor,
    onCheckError,
}: MessageDependencies) => {
    let background = false;
    let attached = false;
    let generation = 0;
    let torReady = false;
    const prepareSession = async () => {
        if (background && !torReady && (store.getTorSettings().running || hasSwitch('tor'))) {
            if (hasSwitch('offline-mode')) throw new Error('Offline');
            await startTor();
            torReady = true;
        }
    };
    const owner = createMessageSystemService({
        isMobile: false,
        now: Date.now,
        getPlatform: () => ({
            suiteEnvironment: 'desktop',
            suiteVersion: getSuiteVersion(),
            commitHash: getCommitHash(),
            osName: getDesktopOs(),
            osVersion: process.getSystemVersion?.(),
            browserName: '',
            browserVersion: '',
        }),
        bundled: jws,
        verify: value => verifyConfigJws(value, verifyMessageSystemJws),
        save: seed => {
            const saved = store.getMessageSystem();
            if (
                saved &&
                saved.configSource === seed.configSource &&
                saved.currentSequence === seed.currentSequence &&
                saved.signedConfig === seed.signedConfig
            )
                return;
            store.saveMessageSystem(seed);
        },
        schedule: (check, interval) => {
            const timer = setInterval(() => {
                void check().catch(onCheckError);
            }, interval);

            return () => clearInterval(timer);
        },
        fetchRemote: () =>
            fetchRemoteConfigJws(getRemoteConfigUrl(isCodesignBuild()), async (url, { signal }) => {
                const epoch = generation;
                await prepareSession();
                const { running, host, port } = store.getTorSettings();
                if (background && hasSwitch('tor') && !running)
                    throw new Error('Tor has not started');
                if (running && (await session.resolveProxy(url)) !== `SOCKS5 ${host}:${port}`) {
                    throw new Error('Tor proxy is not ready');
                }

                if (epoch !== generation || signal?.aborted) throw new Error('Stopped');

                return session.fetch(url, {
                    signal,
                    credentials: 'omit',
                    headers: { 'User-Agent': session.getUserAgent() },
                });
            }),
    });

    const stop = () => {
        generation++;
        attached = false;
        background = false;
        owner.reset();
    };
    const reset = () => {
        stop();
        store.resetMessageSystem();
    };
    ipcMain.on('store/clear', reset);
    ipcMain.on('message-system/reset', reset);
    ipcMain.on('message-system/context', ({ sender }, value) => {
        if (sender === mainWindowProxy.getInstance()?.webContents && isValidContext(value))
            owner.context(value);
    });
    ipcMain.on('message-system/intent', ({ sender }, value) => {
        if (
            sender === mainWindowProxy.getInstance()?.webContents &&
            attached &&
            isValidIntent(value)
        )
            owner.intent(value);
    });
    ipcMain.handle('message-system/connect', async ({ sender }, seed) => {
        if (sender !== mainWindowProxy.getInstance()?.webContents)
            throw new Error('Unexpected message client');
        // Only the consent-gated preloader connects. Accept user preferences, never a renderer config.
        const preferences = readPreferences(seed);
        const epoch = generation;
        await owner.start(
            store.getMessageSystem() ?? {
                configSource: preferences.configSource,
                currentSequence: preferences.currentSequence,
            },
        );
        if (
            epoch !== generation ||
            sender.isDestroyed() ||
            sender !== mainWindowProxy.getInstance()?.webContents
        )
            return owner.snapshot();
        if (!attached) owner.restorePreferences(preferences);
        attached = true;
        background = false;
        owner.subscribe(snapshot =>
            mainWindowProxy.getInstance()?.webContents.send('message-system/snapshot', snapshot),
        );

        return owner.snapshot();
    });
    mainWindowProxy.on('destroy', owner.detach);
    mainWindowProxy.on('init', window => {
        window.webContents.once('destroyed', owner.detach);
        window.webContents.on('did-start-navigation', event => {
            if (event.isMainFrame && !event.isSameDocument) owner.detach();
        });
    });
    const startBackground = () => {
        const seed = store.getMessageSystem();
        if (!seed || background) return;
        background = true;
        void owner.start(seed).catch(() => {
            stop();
            onCheckError();
        });
    };

    return { startBackground, stop };
};
