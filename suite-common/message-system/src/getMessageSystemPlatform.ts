import { type MessageSystemPlatform } from '@suite-common/message-system-core';
import { getBrowserName, getBrowserVersion } from '@suite-common/suite-utils';
import { getCommitHash, getEnvironment, getOsName, getSuiteVersion } from '@trezor/env-utils';

import { getCachedOsVersion } from './cachedEnvData';

export const getMessageSystemPlatform = (): MessageSystemPlatform => ({
    osName: getOsName(),
    osVersion: getCachedOsVersion(),
    browserName: getBrowserName(),
    browserVersion: getBrowserVersion(),
    suiteEnvironment: getEnvironment(),
    suiteVersion: getSuiteVersion(),
    commitHash: getCommitHash(),
});
