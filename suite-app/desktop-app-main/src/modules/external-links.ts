/**
 * Opens external links in the default browser (displays a warning when using Tor)
 */
import { dialog, shell } from 'electron';
import { type HandlerDetails } from 'electron/main';

import * as config from '../config';
import type { ModuleInit } from './module';

export const SERVICE_NAME = 'external-links';

export const init: ModuleInit = ({ mainWindowProxy, store, logger }) => {
    mainWindowProxy.on('init', mainWindow => {
        mainWindow.webContents.setWindowOpenHandler((details: HandlerDetails) => {
            const { url } = details;
            const { protocol, origin, pathname } = new URL(url);
            // The query and the fragment can carry one-time tokens, so they are not logged.
            const loggedUrl = `${origin}${pathname}`;

            // https://benjamin-altpeter.de/shell-openexternal-dangers/
            if (!config.allowedProtocols.includes(protocol)) {
                logger.error(SERVICE_NAME, `Protocol '${protocol}' not allowed`);

                return { action: 'deny' };
            }

            if (config.oauthUrls.some(u => url.startsWith(u))) {
                logger.info(SERVICE_NAME, `${loggedUrl} was allowed (OAuth list)`);
            }

            if (url !== mainWindow.webContents.getURL()) {
                const torSettings = store.getTorSettings();
                if (torSettings.running) {
                    // TODO: Replace with in-app modal
                    const result = dialog.showMessageBoxSync(mainWindow, {
                        type: 'warning',
                        message: "You're leaving Trezor Suite",
                        detail: `This link will open in your default browser, outside Tor protection. Verify the URL before continuing.\n\n${url}`,
                        buttons: ['Cancel', 'Continue'],
                    });
                    const cancel = result === 0;
                    logger.info(
                        SERVICE_NAME,
                        `${loggedUrl} was ${cancel ? 'not ' : ''}allowed by user in TOR mode`,
                    );

                    if (cancel) {
                        // do nothing
                        return { action: 'deny' };
                    }
                }
                logger.info(SERVICE_NAME, `${loggedUrl} opened in default browser`);
            }

            // open URL in the user's default browser instead of headless browser window
            shell.openExternal(url).catch(err =>
                dialog.showMessageBoxSync(mainWindow, {
                    type: 'error',
                    message: `${err} ${url}`,
                }),
            );

            // do not open headless browser window
            return { action: 'deny' };
        });
    });
};
