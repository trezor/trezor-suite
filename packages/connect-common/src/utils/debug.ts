import { LogsManager } from '@trezor/logger';

import { LOGGER_TOPICS } from '../constants';

const green = '#bada55';
const blue = '#20abd8';
const orange = '#f4a744';

const colors: Record<string, string> = {
    // blue, npm package related
    [LOGGER_TOPICS.CONNECT]: `color: ${blue}; background: #000;`,
    [LOGGER_TOPICS.WEB]: `color: ${blue}; background: #000;`,
    [LOGGER_TOPICS.WEBEXTENSION]: `color: ${blue}; background: #000;`,
    // orange, api related
    [LOGGER_TOPICS.CORE]: `color: ${orange}; background: #000;`,
    // green, device related
    [LOGGER_TOPICS.DEVICE]: `color: ${green}; background: #000;`,
    [LOGGER_TOPICS.DEVICE_COMMANDS]: `color: ${green}; background: #000;`,
    [LOGGER_TOPICS.TRANSPORT]: `color: ${green}; background: #000;`,
};

const logsManager = new LogsManager({ colors });

export const initLog = logsManager.initLog.bind(logsManager);
export const setLogWriter = logsManager.setLogWriter.bind(logsManager);
export const enableLog = logsManager.enableLog.bind(logsManager);
export const enableLogByPrefix = logsManager.enableLogByPrefix.bind(logsManager);
export const getLog = logsManager.getLog.bind(logsManager);
