import { app as electronApp } from 'electron';
import path from 'path';

import { isDevEnv } from '@suite-common/suite-utils';
import { isCodesignBuild } from '@trezor/env-utils';

import { createDesktopMainCompositionRoot } from './createDesktopMainCompositionRoot';
import { hasSwitch } from './libs/process-switches';
import { isLaunchDeeplinkUnpermitted, showUnpermittedDeeplinkAlertAndExit } from './libs/protocol';
import { getUnsafeSwitchesPerEnv, showUnsafeSwitchesAlertAndExit } from './libs/unsafe-switches';
import { clearUserDataOptimistically, initUserData } from './libs/user-data';

process.traceProcessWarnings = true;

// Node deprecation warnings are only useful during development
if (isCodesignBuild()) {
    process.noDeprecation = true;
}

// Without PLAYWRIGHT_RUN env variable, the version is set to 0.0 during e2e tests, and auto-updater fails to load
// @ts-expect-error using internal electron API to set suite version in dev mode correctly
if (isDevEnv || process.env.PLAYWRIGHT_RUN) electronApp.setVersion(process.env.VERSION);

// Unpacked applications (development and E2E) keep their resources in `build/static`.
global.resourcesPath = electronApp.isPackaged
    ? process.resourcesPath
    : path.join(__dirname, '..', 'build', 'static');

const parseRemoveUserDataSwitch = () => {
    if (hasSwitch('remove-user-data-on-start')) {
        clearUserDataOptimistically();
    }
};

const startApp = () => {
    parseRemoveUserDataSwitch();

    initUserData(); // has to be before initSentry and logger

    const { app } = createDesktopMainCompositionRoot();

    app();
};

// Perform both startup checks – abort launching the app if Suite was executed with potentially dangerous arguments.
const unsafeSwitches = getUnsafeSwitchesPerEnv();
if (isLaunchDeeplinkUnpermitted()) {
    showUnpermittedDeeplinkAlertAndExit();
} else if (unsafeSwitches.length > 0) {
    showUnsafeSwitchesAlertAndExit(unsafeSwitches);
} else {
    startApp();
}
