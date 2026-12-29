import { test } from '@playwright/test';

import TrezorConnect from '@trezor/connect-web';

type ConnectSettings = Parameters<typeof TrezorConnect.init>[0];

export const initTrezorConnect = (settings?: Partial<ConnectSettings>) =>
    test.step(
        settings?.requestedPermissions
            ? 'Initialize TrezorConnect with declared permissions'
            : 'Initialize TrezorConnect',
        () =>
            TrezorConnect.init({
                manifest: {
                    appUrl: 'http://localhost:8080',
                    email: '',
                    appName: 'Tester',
                },
                coreMode: 'suite-desktop',
                debug: true,
                ...settings,
            }),
    );
