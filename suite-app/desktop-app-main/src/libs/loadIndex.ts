import { type BrowserWindow } from 'electron';

import { isDevEnv } from '@suite-common/suite-utils';

import type { ILogger } from './logger';
import { devRendererOrigin } from '../config';

type LoadIndexParams = {
    mainWindow: BrowserWindow;
    logger: ILogger;
};

export const loadIndex = ({ mainWindow, logger }: LoadIndexParams) => {
    if (isDevEnv) {
        logger.debug('init', `Load URL ${devRendererOrigin}/`);
        mainWindow.loadURL(`${devRendererOrigin}/`);
    } else {
        logger.debug('init', `Load URL build/index.html`);
        mainWindow.loadFile('build/index.html');
    }
};
