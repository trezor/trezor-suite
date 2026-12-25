import { ElectronApplication, Page, _electron as electron } from '@playwright/test';
import { createWriteStream, ensureDirSync } from 'fs-extra';
import path from 'path';

import { TrezorUserEnvLink } from '@trezor/trezor-user-env-link';

import { BRIDGE_VERSION } from './bridge';

const appDir = path.join(__dirname, '../../../suite-app/desktop-app');
const showConnectLogsArgument = '--state.suite.settings.debug.showConnectLogs=true';
// #15670 Bug in desktop app that loglevel is ignored
const logLevelArgument = `--log-level=${process.env.LOGLEVEL ?? 'debug'}`;
const disableHWAccelerationArgument = '--disable-gpu'; // to fix chromium error GetVSyncParametersIfAvailable()
const removeUserDataArgument = '--remove-user-data-on-start';
const exposeStoreArgument = '--expose-store';
const automationToolsArgument = '--automation-tools';

export type LaunchSuiteParams = {
    keepUserData?: boolean;
    remoteDebuggingPort?: number;
    skipVideoRecording?: boolean;
    bridgeDaemon?: 'with-ui' | 'without-ui';
    exposeConnectWs?: boolean;
    offlineMode?: boolean;
    enableAutomationTools?: boolean;
    locale?: string;
    colorScheme?: 'light' | 'dark' | 'no-preference' | null | undefined;
    artefactFolder: string;
    viewport: { width: number; height: number };
    disableAuthenticityCheck?: boolean;
};

export type Suite = {
    electronApp: ElectronApplication;
    window: Page;
};

const formatErrorLogMessage = (data: string) => {
    const red = '\x1b[31m';
    const reset = '\x1b[0m';
    const bold = '\x1b[1m';
    const unbold = '\x1b[22m';
    const timestamp = new Date().toISOString();

    return `${timestamp} - ${bold}${red}ERROR${unbold}: ${data}${reset}`;
};

const inheritedEnvNamePattern =
    /^(PATH|HOME|USER|LOGNAME|SHELL|LANG|LANGUAGE|LC_[A-Z]+|TZ|TMPDIR|TMP|TEMP|DISPLAY|XAUTHORITY|WAYLAND_DISPLAY|XDG_[A-Z_]+|DBUS_SESSION_BUS_ADDRESS|ELECTRON_DISABLE_SANDBOX|LIBGL_[A-Z_]+|CI|SYSTEMROOT|WINDIR|SYSTEMDRIVE|HOMEDRIVE|HOMEPATH|APPDATA|LOCALAPPDATA|USERPROFILE|ALLUSERSPROFILE|PROGRAMDATA|PROGRAMFILES(\(X86\))?|COMSPEC|PATHEXT|PSMODULEANALYSISCACHEPATH|NUMBER_OF_PROCESSORS|PROCESSOR_[A-Z_]+|COMPUTERNAME|USERNAME|OS)$/i;

const buildEnv = () => {
    const env: Record<string, string> = { PLAYWRIGHT_RUN: 'true' };
    for (const [name, value] of Object.entries(process.env)) {
        if (value !== undefined && inheritedEnvNamePattern.test(name)) {
            env[name] = value;
        }
    }

    return env;
};

const buildArgs = (params: LaunchSuiteParams) => {
    const args = [
        // This needs to be just path to the app root, so it is same as for production builds,
        // electron will resolve the path to app.js from the package.json => "main": "dist/app.js",
        appDir,

        exposeStoreArgument,
        `--width=${params.viewport.width}`,
        `--height=${params.viewport.height}`,
        logLevelArgument,
        disableHWAccelerationArgument,
        showConnectLogsArgument,
    ];

    if (params.remoteDebuggingPort) {
        args.push(`--remote-debugging-port=${params.remoteDebuggingPort}`);
    }

    if (params.bridgeDaemon) {
        args.push(
            params.bridgeDaemon === 'with-ui' ? '--bridge-daemon-show-ui' : '--bridge-daemon',
        );
    }

    if (params.exposeConnectWs) {
        args.push('--expose-connect-ws');
    }

    if (params.offlineMode) {
        args.push('--offline-mode');
    }

    if (params.enableAutomationTools) {
        args.push(automationToolsArgument);
    }

    const deleteUserData = !params.keepUserData;
    if (deleteUserData) {
        args.push(removeUserDataArgument);
    }

    return args;
};

const setupLoggingToFile = (electronApp: ElectronApplication, params: LaunchSuiteParams) => {
    const logFilePath = path.join(params.artefactFolder, 'electron-logs.txt');
    ensureDirSync(params.artefactFolder);
    const logStream = createWriteStream(logFilePath, { flags: 'a' });

    electronApp.process().stdout?.on('data', data => logStream.write(data.toString()));
    electronApp
        .process()
        .stderr?.on('data', data => logStream.write(formatErrorLogMessage(data.toString())));
    electronApp.process().on('close', () => {
        logStream.end();
    });
};

export const launchSuiteElectronApp = async (params: LaunchSuiteParams) => {
    if (!params.bridgeDaemon) {
        await TrezorUserEnvLink.startBridge(BRIDGE_VERSION);
    }

    let recordVideo;
    if (!params.skipVideoRecording) {
        recordVideo = {
            dir: params.artefactFolder,
            size: params.viewport,
        };
    }

    const electronApp = await electron.launch({
        cwd: appDir,
        args: buildArgs(params),
        env: buildEnv(),
        colorScheme: params.colorScheme,
        locale: params.locale,
        recordVideo,
    });

    setupLoggingToFile(electronApp, params);

    return electronApp;
};

// --width/--height size the outer window, so on Windows the frame would eat part of the viewport.
const setContentSize = async ({
    electronApp,
    window,
    viewport,
}: Suite & Pick<LaunchSuiteParams, 'viewport'>) => {
    const browserWindow = await electronApp.browserWindow(window);
    const [width, height] = await browserWindow.evaluate((win, size) => {
        win.setContentSize(size.width, size.height);

        return win.getContentSize();
    }, viewport);
    if (width !== viewport.width || height !== viewport.height) {
        console.warn(
            `Content size ${width}x${height} differs from the requested ${viewport.width}x${viewport.height}`,
        );
    }
};

export const launchSuite = async (params: LaunchSuiteParams): Promise<Suite> => {
    const electronApp = await launchSuiteElectronApp(params);
    const window = await electronApp.firstWindow();
    await setContentSize({ electronApp, window, viewport: params.viewport });

    return { electronApp, window };
};
