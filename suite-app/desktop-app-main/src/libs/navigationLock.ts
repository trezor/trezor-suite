import type { WebContents } from 'electron';

import type { ILogger } from './logger';

type NavigationLockDeps = {
    isInAppBrowser: (webContentsId: number) => boolean;
    logger: Pick<ILogger, 'error'>;
};

/**
 * Blocks every navigation of `contents` away from the loaded document.
 * See: https://www.electronjs.org/docs/latest/tutorial/security#13-disable-or-limit-navigation
 */
export const installNavigationLock = (
    contents: Pick<WebContents, 'id' | 'on'>,
    { isInAppBrowser, logger }: NavigationLockDeps,
) => {
    /**
     * The apps-embedding module installs its own origin-scoped guard on its view,
     * and that guard is what reports a block back to the renderer.
     * Deferring keeps the decision in one place.
     */
    const preventUnexpectedNavigation = (
        event: { preventDefault: () => void },
        navigationUrl: string,
    ) => {
        if (isInAppBrowser(contents.id)) {
            return;
        }

        logger.error('electron', `Prevented unexpected redirect to: ${navigationUrl}`);
        event.preventDefault();
    };

    contents.on('will-navigate', preventUnexpectedNavigation);
};
