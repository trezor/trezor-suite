import type { WebContents } from 'electron';

import { safeParseUrl } from '@trezor/utils';

import type { ILogger } from './logger';

type NavigationLockDeps = {
    isInAppBrowser: (webContentsId: number) => boolean;
    logger: Pick<ILogger, 'error'>;
};

// The DevTools frontend is Chromium's own UI, not a document of ours, and it loads extension
// panels such as React DevTools into subframes. Decided by the URL `contents` already shows, so a
// navigation of any other WebContents towards devtools: is still blocked.
const isDevToolsFrontend = (contents: Pick<WebContents, 'getURL'>) =>
    safeParseUrl(contents.getURL())?.protocol === 'devtools:';

/**
 * Blocks every navigation of `contents` away from the loaded document.
 * See: https://www.electronjs.org/docs/latest/tutorial/security#13-disable-or-limit-navigation
 */
export const installNavigationLock = (
    contents: Pick<WebContents, 'id' | 'on' | 'getURL'>,
    { isInAppBrowser, logger }: NavigationLockDeps,
) => {
    /*
     The in-app browser view and its popups have their own origin-scoped guards on will-navigate
     and on main-frame will-redirect, which also report a block back to the renderer. Their
     subframes are guarded by nothing: they hold third-party pages, sandboxed and without the
     preload, so they cannot reach IPC.
    */
    const preventUnexpectedNavigation = (
        event: { preventDefault: () => void },
        navigationUrl: string,
    ) => {
        if (isInAppBrowser(contents.id) || isDevToolsFrontend(contents)) {
            return;
        }

        logger.error('electron', `Prevented unexpected redirect to: ${navigationUrl}`);
        event.preventDefault();
    };

    // Fires only for navigations the main frame starts itself, e.g. a link or `window.location`.
    contents.on('will-navigate', preventUnexpectedNavigation);
    // Server-side redirects, which will-navigate does not see, in any frame.
    contents.on('will-redirect', preventUnexpectedNavigation);
    // Subframe navigations, which will-navigate does not see either.
    contents.on('will-frame-navigate', details => {
        // For the main frame it fires exactly when will-navigate does, which already decides.
        if (details.isMainFrame) {
            return;
        }

        preventUnexpectedNavigation(details, details.url);
    });
};
