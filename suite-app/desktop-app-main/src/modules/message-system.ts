import type { Session } from 'electron';

import type { MessageSeed } from '@suite/desktop-app-api';
// eslint-disable-next-line local-rules/no-package-deep-imports -- Only the generated data belongs in main. The public entry point loads React and Redux.
import { jws } from '@suite-common/message-system/files/config.v1';
import {
    type MessageSystemState,
    createMessageSystemService,
    fetchRemoteConfigJws,
    getRemoteConfigUrl,
    messageSystemInitialState,
    restoreVerifiedProfile,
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
    ensureTorReady: () => Promise<void>;
    onCheckError: () => void;
};

export const initMessageSystem = ({
    store,
    mainWindowProxy,
    session,
    ensureTorReady,
    onCheckError,
}: MessageDependencies) => {
    let attached = false;
    let generation = 0;
    let revision = 0;
    let started: Promise<void> | undefined;
    let state = messageSystemInitialState;
    let decision = store.getMessageSystem()?.analyticsDecision;
    const save = ({
        signedConfig,
        currentSequence,
        configSource,
        dismissedMessages,
    }: MessageSystemState) => {
        if (decision === undefined) return;
        store.saveMessageSystem(decision, {
            signedConfig,
            currentSequence,
            configSource,
            dismissedMessages,
        });
    };
    const confirm = (enabled: boolean) => {
        if (typeof enabled !== 'boolean') return;
        decision = enabled;
        if (started) save(state);
    };
    const verify = (value: string) => verifyConfigJws(value, verifyMessageSystemJws);
    const publish = (next: MessageSystemState) => {
        if (
            state.currentSequence !== next.currentSequence ||
            state.signedConfig !== next.signedConfig ||
            state.configSource !== next.configSource ||
            state.dismissedMessages !== next.dismissedMessages
        )
            save(next);
        state = next;
        revision++;
        if (attached)
            mainWindowProxy
                .getInstance()
                ?.webContents.send('message-system/snapshot', { revision, state });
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
        verify,
        schedule: (check, interval) => {
            const timer = setInterval(() => {
                void check().catch(onCheckError);
            }, interval);

            return () => clearInterval(timer);
        },
        fetchRemote: () =>
            fetchRemoteConfigJws(getRemoteConfigUrl(isCodesignBuild()), async (url, { signal }) => {
                const epoch = generation;
                if (hasSwitch('offline-mode')) throw new Error('Offline');
                if (store.getTorSettings().running || hasSwitch('tor')) {
                    await ensureTorReady();
                    const { running, host, port } = store.getTorSettings();
                    if (
                        !running ||
                        (await session.resolveProxy(url)) !== `SOCKS5 ${host}:${port}` ||
                        !store.getTorSettings().running
                    )
                        throw new Error('Tor proxy is not ready');
                }

                if (epoch !== generation || signal?.aborted) throw new Error('Stopped');

                return session.fetch(url, {
                    signal,
                    credentials: 'omit',
                    redirect: 'error',
                    cache: 'no-store',
                    headers: { 'User-Agent': session.getUserAgent() },
                });
            }),
    });

    const stop = () => {
        generation++;
        attached = false;
        started = undefined;
        state = messageSystemInitialState;
        revision++;
        owner.reset();
    };
    const start = (preferences: MessageSeed) => {
        const saved = store.getMessageSystem()?.seed;
        state = {
            ...restoreVerifiedProfile(saved ? [preferences, saved] : [preferences], verify),
            configSource: preferences.configSource,
            dismissedMessages: preferences.dismissedMessages,
        };
        save(state);
        started = owner.start(state, publish);

        return started;
    };
    const startBackground = () => {
        const saved = store.getMessageSystem();
        if (!saved || decision === undefined || started) return;
        void start(saved.seed).catch(onCheckError);
    };
    const check = () => {
        void owner.check().catch(onCheckError);
    };
    const connect = async (seed: MessageSeed) => {
        if (decision === undefined) throw new Error('Pending analytics decision');
        const preferences = readPreferences(seed);
        attached = true;
        if (!started || preferences.currentSequence > state.currentSequence) {
            await start(preferences);
        } else {
            await started;
        }

        return { revision, state };
    };
    const reset = () => {
        decision = undefined;
        stop();
        store.resetMessageSystem();
    };
    ipcMain.on('store/clear', reset);
    ipcMain.on('message-system/decision', ({ sender }, enabled) => {
        if (sender === mainWindowProxy.getInstance()?.webContents) confirm(enabled);
    });
    ipcMain.on('message-system/reset', ({ sender }) => {
        if (sender === mainWindowProxy.getInstance()?.webContents) reset();
    });
    ipcMain.on('message-system/check', ({ sender }) => {
        if (attached && sender === mainWindowProxy.getInstance()?.webContents) check();
    });
    ipcMain.on('message-system/context', ({ sender }, value) => {
        if (sender === mainWindowProxy.getInstance()?.webContents && isValidContext(value))
            owner.setContext(value);
    });
    ipcMain.on('message-system/intent', ({ sender }, value) => {
        if (
            sender === mainWindowProxy.getInstance()?.webContents &&
            attached &&
            isValidIntent(value)
        ) {
            owner.send(value);
            if (value.kind === 'setConfigSource') started = undefined;
        }
    });
    ipcMain.handle('message-system/connect', ({ sender }, seed) => {
        if (sender !== mainWindowProxy.getInstance()?.webContents)
            throw new Error('Unexpected message client');

        return connect(seed);
    });
    const detach = () => {
        attached = false;
        owner.setContext(undefined);
    };
    mainWindowProxy.on('destroy', detach);
    mainWindowProxy.on('init', window => {
        window.webContents.on('did-start-navigation', event => {
            if (event.isMainFrame && !event.isSameDocument) detach();
        });
    });

    return { connect, stop, detach, confirm, reset, startBackground, check };
};
