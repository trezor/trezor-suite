import { type Session, type WebContents } from 'electron';

import { isDevEnv } from '@suite-common/suite-utils';

import type { ILogger } from './logger';
import { type MainWindowProxy } from './main-window-proxy';
import { isFileUrlInsideDirectory } from './rendererLocation';
import { devRendererOrigin } from '../config';
import { type ElectronPermission, type ElectronPermissionCheckDetails } from '../typed-electron';

const SERVICE_NAME = 'session-permissions';

type RestrictDefaultSessionPermissionsParams = {
    defaultSession: Session;
    mainWindowProxy: MainWindowProxy;
    logger: ILogger;
};

type MediaType = NonNullable<ElectronPermissionCheckDetails['mediaType']>;

/** A permission request or check, as both handlers see it. */
type PermissionAsk = {
    webContents: WebContents | null;
    permission: ElectronPermission;
    isMainFrame: boolean;
    requestingUrl: string | undefined;
    mediaTypes: readonly MediaType[];
};

type DenialReason =
    'not the main window' | 'not the main frame' | 'not a Suite page' | 'not used by Suite';

const isSuitePageUrl = (pageUrl: string): boolean => {
    let url: URL;
    try {
        url = new URL(pageUrl);
    } catch {
        return false;
    }

    if (isDevEnv) {
        return url.origin === devRendererOrigin;
    }

    return url.protocol === 'file:' && isFileUrlInsideDirectory(url);
};

const isPermissionUsedBySuite = (
    permission: ElectronPermission,
    mediaTypes: readonly MediaType[],
): boolean => {
    switch (permission) {
        case 'clipboard-sanitized-write':
            return true;
        // The QR scanner asks for the camera only, so anything that includes the microphone is denied.
        case 'media':
            return mediaTypes.length > 0 && mediaTypes.every(mediaType => mediaType === 'video');
        // Not exhaustive on purpose, it's a sensible default to disable all permissions unless explicitely needed,
        // even if future Electron version adds a new one.
        default:
            return false;
    }
};

// A `file:` URL has the opaque origin "null", and its path would carry the user's home directory.
const getReportableOrigin = (pageUrl: string | undefined): string => {
    if (!pageUrl) return 'an unknown page';

    try {
        const url = new URL(pageUrl);

        return url.origin === 'null' ? `${url.protocol}//` : url.origin;
    } catch {
        return 'an invalid URL';
    }
};

const describeDenialReason = (
    denialReason: DenialReason,
    { permission, mediaTypes, requestingUrl }: PermissionAsk,
) => {
    const deniedPermissionDescription =
        mediaTypes.length > 0 ? `"${permission}" (${mediaTypes.join(', ')})` : `"${permission}"`;

    return `Denied the ${deniedPermissionDescription} permission to ${getReportableOrigin(requestingUrl)} (${denialReason})`;
};

/**
 * By default Electron grants every permission to a session without handlers of its own, so Suite's page would
 * hand any frame it loads the camera, the clipboard, notifications and the rest.
 *
 * Suite uses only two permissions: camera for the QR scanner and clipboard writes for the copy buttons.
 * Those are the same that the web app allows itself in its Permissions-Policy (`suite-app/web-app/constants/webSecurityHeaders.ts`).
 * Reading the clipboard stays denied — the renderer must never do it on its own.
 * Note that these permissions only restrict programmatic access by Suite. User can always use ctrl+C & ctrl+V freely.
 *
 * Electron has separate handlers for requests and checks, but it wouldn't make sense to have them differ, so they
 * share one rule, so that for example `navigator.permissions.query` and `enumerateDevices` agree with what a request would get.
 * How do they differ:
 * - Request handler: the page asks for a permission, for example by invoking `navigator.clipboard.writeText()`.
 *   The renderer process must ask only what's explicitely granted here. A denial means a new unhandled feature,
 *   a breaking change in Chromium permission names or a frame that should not be there → log it to Sentry as error.
 * - Check handler: Chromium only wants to know a permission's status, often without the page asking for anything,
 *   for example to decide what `enumerateDevices` reveals. A denied check is routine, so it is not reported to Sentry.
 */
export const restrictDefaultSessionPermissions = ({
    defaultSession,
    mainWindowProxy,
    logger,
}: RestrictDefaultSessionPermissionsParams): void => {
    const getDenialReason = (ask: PermissionAsk): DenialReason | null => {
        // The main window can be recreated, so it is looked up on every ask.
        const mainWebContents = mainWindowProxy.getInstance()?.webContents;
        if (!mainWebContents || ask.webContents?.id !== mainWebContents.id) {
            return 'not the main window';
        }
        // A sandboxed frame of Suite's own files still reports a `file:` URL.
        if (!ask.isMainFrame) {
            return 'not the main frame';
        }
        if (!isSuitePageUrl(ask.requestingUrl ?? '')) {
            return 'not a Suite page';
        }
        if (!isPermissionUsedBySuite(ask.permission, ask.mediaTypes)) {
            return 'not used by Suite';
        }

        return null;
    };

    defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
        const { isMainFrame, requestingUrl } = details;
        const mediaTypes = 'mediaTypes' in details ? (details.mediaTypes ?? []) : [];
        const ask = { webContents, permission, isMainFrame, requestingUrl, mediaTypes };
        const denialReason = getDenialReason(ask);

        if (denialReason) {
            const message = describeDenialReason(denialReason, ask);
            logger.error(SERVICE_NAME, message);
            console.error(SERVICE_NAME, message);
        }

        callback(denialReason === null);
    });

    defaultSession.setPermissionCheckHandler(
        (webContents, permission, _requestingOrigin, details) => {
            const { isMainFrame, requestingUrl } = details;
            const mediaTypes = details.mediaType ? [details.mediaType] : [];
            const ask = { webContents, permission, isMainFrame, requestingUrl, mediaTypes };
            const denialReason = getDenialReason(ask);

            if (denialReason) {
                logger.debug(SERVICE_NAME, describeDenialReason(denialReason, ask));
            }

            return denialReason === null;
        },
    );

    defaultSession.setDevicePermissionHandler(() => false);
};
