import { dialog, app as electronApp } from 'electron';

import { isCodesignBuild } from '@trezor/env-utils';

export const UNSAFE_SWITCHES = [
    // Remote debugging runs script in the page.
    'remote-debugging-port',
    'remote-debugging-pipe',
    // The Node.js inspector runs code in the main process. These are the debug options Electron passes to Node.js,
    // see `IsAllowedOption` in Electron's `shell/common/node_bindings.cc`.
    // The `EnableNodeCliInspectArguments` fuse already makes Node.js ignore them, see `setElectronFuses.mjs`, this is defence-in-depth.
    'inspect',
    'inspect-brk',
    'inspect-brk-node',
    'inspect-port',
    'inspect-publish-uid',
    'debug',
    'debug-brk',
    'debug-port',
    // Chromium runs a program of the caller's choice around or in place of its child processes.
    'renderer-cmd-prefix',
    'utility-cmd-prefix',
    'gpu-launcher',
    'browser-subprocess-path',
    // Chromium's HTTPS traffic can be intercepted, decrypted or written to a file in plain text.
    'ignore-certificate-errors',
    'ignore-certificate-errors-spki-list',
    'ssl-key-log-file',
    'log-net-log',
    // The page can read responses from any origin, even with `webSecurity` enabled.
    'disable-web-security',
];

type SwitchReader = Pick<Electron.CommandLine, 'hasSwitch'>;

/**
 * Reads the switches from Chromium's command line, not from `process.argv`: Chromium also accepts them with
 * a single dash, and on Windows with a slash and in any letter case.
 */
export const getUnsafeSwitches = (commandLine: SwitchReader) =>
    UNSAFE_SWITCHES.filter(switchName => commandLine.hasSwitch(switchName));

const showUnsafeSwitchesAlertAndExit = (unsafeSwitches: string[]) => {
    // Chromium applies these switches only once the app is ready, so exiting before that keeps them without effect.
    dialog.showErrorBox(
        'Unsafe switches are not allowed',
        `Trezor Suite was started with ${unsafeSwitches.map(switchName => `--${switchName}`).join(', ')}, which would let another program control it or read its traffic, so it will close.\nIf you did not add this yourself, a program on this computer may be trying to take control of Trezor Suite.`,
    );
    electronApp.exit(1);
};

/**
 * Shows an alert and exits a codesigned app that was started with an unsafe switch.
 * Returns whether the app is exiting.
 */
export const exitIfUnsafeSwitchesInCodesignBuild = (): boolean => {
    if (!isCodesignBuild()) return false;

    const unsafeSwitches = getUnsafeSwitches(electronApp.commandLine);
    if (unsafeSwitches.length === 0) return false;

    showUnsafeSwitchesAlertAndExit(unsafeSwitches);

    return true;
};
