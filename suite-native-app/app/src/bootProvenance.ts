import { isDetoxTestBuild } from '@suite-native/config';

export const BOOT_LOG_PREFIX = '__TREZOR_E2E_BOOT__';

// `null` rather than a missing key when the build did not set the commit.
export const formatBootLogLine = (jsCommit: string | undefined) =>
    `${BOOT_LOG_PREFIX} ${JSON.stringify({ jsCommit: jsCommit ?? null })}`;

/** Logs which JS commit the bundle was built from, so a Detox run can confirm the bundle it tested. */
export const logBootProvenance = () => {
    if (!isDetoxTestBuild()) return;

    // The device log is the only app-to-test channel Detox gives us; babel.config.js keeps this call.
    // eslint-disable-next-line no-console
    console.log(formatBootLogLine(process.env.EXPO_PUBLIC_SUITE_JS_COMMIT));
};
