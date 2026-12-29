import {
    type ElectronMainOptions,
    IPCMode,
    captureConsoleIntegration,
    init,
} from '@sentry/electron/main';
import { session } from 'electron';

import { SENTRY_CONFIG, SENTRY_E2E_CONFIG } from '@suite/sentry';
import { TorStatus } from '@suite/tor-types';

import type { Store } from './store';
import type { MainThreadEmitter } from '../modules';
import { hasSwitch } from './process-switches';
import { isRendererUrl } from './renderer-protocol';
import { strictUrlSchema } from './strict-url';

interface InitSentryParams {
    mainThreadEmitter: MainThreadEmitter;
    store: Store;
}

/**
 * A page of the app's own files: the SDK replaces the `file://` path of the app with `app:///`
 * before it records the URL.
 */
const normalizedAppFileUrlSchema = strictUrlSchema.refine(
    url => url.protocol === 'app:' && url.host === '',
);

/**
 * @sentry/electron attaches each renderer's last URL to Electron breadcrumbs and renderer crash reports.
 * Suite's own window loads from the renderer origin, and the SDK normalizes its `file://` pages
 * (the legacy-origin-storage export page) to `app:///`; any other URL is a page the in-app browser
 * loaded, which can be a URL the user typed or one carrying an address or an OAuth code.
 */
const isSuiteRendererUrl = (url: unknown) =>
    isRendererUrl(url) || normalizedAppFileUrlSchema.safeParse(url).success;

const ELECTRON_MAIN_SENTRY_CONFIG = {
    ...SENTRY_CONFIG,
    beforeBreadcrumb: (breadcrumb, hint) => {
        if (breadcrumb.category === 'electron' && !isSuiteRendererUrl(breadcrumb.data?.url)) {
            delete breadcrumb.data?.url;
        }

        return SENTRY_CONFIG.beforeBreadcrumb
            ? SENTRY_CONFIG.beforeBreadcrumb(breadcrumb, hint)
            : breadcrumb;
    },
    beforeSend: event => {
        const electronContext = event.contexts?.electron;

        if (electronContext && !isSuiteRendererUrl(electronContext.crashed_url)) {
            delete electronContext.crashed_url;
        }

        return SENTRY_CONFIG.beforeSend(event);
    },
    // Force turn off Sentry in offline mode, because prevent noise from Sentry (blocked domains).
    enabled: SENTRY_CONFIG.enabled && !hasSwitch('offline-mode'),
    // Main applies the e2e environment and error sampling to renderer events and spans too.
    ...(process.env.PLAYWRIGHT_RUN ? SENTRY_E2E_CONFIG : {}),
    // Important: must be a function to keep default Sentry integrations; an array would mean ONLY those specific integrations.
    integrations: defaults => [
        // src/preload.ts imports @sentry/electron/preload itself. In the bundled main process,
        // PreloadInjection would only find Sentry's preload on the machine that built the app.
        ...defaults.filter(i => !['MainProcessSession', 'PreloadInjection'].includes(i.name)),
        captureConsoleIntegration({ levels: ['error'] }),
    ],

    ipcMode: IPCMode.Classic,
    getSessions: () => [session.defaultSession],
    // Required for renderer (browser) profiling: the renderer collects profiles via
    // browserProfilingIntegration and ships them to the main process over IPC, but they are
    // only re-attached to transaction envelopes (and thus actually sent to Sentry) when the
    // main process runs rendererProfilingIntegration, which is added by this flag. Enabling it
    // also makes the SDK inject the `Document-Policy: js-profiling` response header required by
    // the JS Self-Profiling API into every session returned by getSessions().
    enableRendererProfiling: true,
} as ElectronMainOptions;

export const initSentry = ({ mainThreadEmitter, store }: InitSentryParams) => {
    let torStatus = TorStatus.Enabling;

    mainThreadEmitter.on('module/tor-status-update', (newStatus: TorStatus) => {
        torStatus = newStatus;
    });

    const transportOptions = {
        // If Tor is enabled but not running, don't send the event but put it in a queue.
        // Queue can be inspected in the `sentry/queue` folder of the environment's userData dir.
        shouldSend: () => !(store.getTorSettings().running && torStatus !== TorStatus.Enabled),
    };

    init({ ...ELECTRON_MAIN_SENTRY_CONFIG, transportOptions });
};
