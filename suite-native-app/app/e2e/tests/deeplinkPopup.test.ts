import { expect as jestExpect } from '@jest/globals';
import { exec } from 'child_process';

import { CARDANO, PROTO } from '@trezor/connect';
import TrezorConnect from '@trezor/connect-mobile';
import { TrezorUserEnvLink } from '@trezor/trezor-user-env-link';

import { btcDiscoveryFinishedStateT3T1 } from '../fixtures/btcDiscoveryFinishedStateT3T1';
import { deviceAutoEjectState } from '../fixtures/deviceAutoEjectState';
import { onboardingCompletedState } from '../fixtures/onboardingCompletedState';
import { onDeviceManager } from '../pageObjects/deviceManagerActions';
import { onDeviceOnboarding } from '../pageObjects/deviceOnboardingActions';
import { DeepLinkServer } from '../support/deepLinkServer';
import { openApp, preparePreloadedReduxState, prepareTrezorEmulator } from '../support/setup';
import { waitForVisible } from '../support/utils';

const deepLinkServer = new DeepLinkServer();

const openUriScheme = (url: string, platformToOpen: 'android') => {
    const command = `yarn exec uri-scheme open '${url.replace(/'/g, '%27')}' --${platformToOpen} --raw`;

    exec(command, (err, stdout, stderr) => {
        if (err) {
            console.error(err);

            return;
        }
        // eslint-disable-next-line no-console
        console.info(stdout);
        console.error(stderr);
    });
};

const initTrezorConnect = (deeplinkCallbackUrl = `${deepLinkServer.url}/connect/`) =>
    TrezorConnect.init({
        manifest: {
            email: 'developer@xyz.com',
            appName: 'Trezor Connect Tests',
            appUrl: 'http://your.application.com',
        },
        deeplinkOpen: url => {
            openUriScheme(url, 'android');
        },
        deeplinkCallbackUrl,
        connectSrc: 'https://dev.suite.sldev.cz/connect/develop/',
    });

const preloadedState = preparePreloadedReduxState(
    onboardingCompletedState,
    btcDiscoveryFinishedStateT3T1,
    deviceAutoEjectState,
);

describe('Deeplink connect popup. [@androidOnly @T3T1]', () => {
    beforeAll(async () => {
        await deepLinkServer.start();
        await device.reverseTcpPort(deepLinkServer.port);
    });

    beforeEach(async () => {
        await prepareTrezorEmulator();
        await openApp({ args: { preloadedState } });
        await onDeviceOnboarding.passInitializedDeviceChecks();
        await onDeviceManager.assertDeviceSwitcherState({ title: 'Connected' });

        // This `TrezorConnect` instance here is pretending to be the integrator or @trezor/connect-mobile
        await initTrezorConnect();
    });

    afterAll(async () => {
        await device.unreverseTcpPort(deepLinkServer.port);
        await deepLinkServer.stop();
    });

    it('Handle deeplink', async () => {
        const promise = TrezorConnect.getAddress({
            path: "m/49'/0'/0'/0/0",
            coin: 'btc',
        });

        await waitForVisible(by.id('@popup/deeplink-info'));

        // Skip waiting for Reanimated animations.
        await device.disableSynchronization();

        const permissionButton = element(by.id('@popup/call-device'));
        await waitForVisible(permissionButton);
        await permissionButton.tap();

        const confirmButton = element(by.id('@popup/confirm-addresses'));
        await waitForVisible(confirmButton);
        await confirmButton.tap();

        await device.enableSynchronization();
        await TrezorUserEnvLink.pressYes();

        const response = await promise;

        jestExpect(response).toEqual({
            success: true,
            id: jestExpect.any(String),
            payload: jestExpect.objectContaining({
                path: [2147483697, 2147483648, 2147483648, 0, 0],
                serializedPath: "m/49'/0'/0'/0/0",
                address: jestExpect.any(String),
            }),
        });
    });

    it('remembers an established callback origin', async () => {
        const first = TrezorConnect.getAddress({
            path: "m/49'/0'/0'/0/0",
            coin: 'btc',
        });

        await waitForVisible(by.id('@popup/deeplink-info'));

        // Skip waiting for Reanimated animations.
        await device.disableSynchronization();

        await waitForVisible(by.id('@popup/remember'));
        await element(by.id('@popup/remember')).tap();
        await element(by.id('@popup/call-device')).tap();

        await waitForVisible(by.id('@popup/confirm-addresses'));
        await element(by.id('@popup/confirm-addresses')).tap();

        await device.enableSynchronization();
        await TrezorUserEnvLink.pressYes();
        jestExpect(await first).toMatchObject({ success: true });

        // The same callback origin is remembered: the next call goes straight to the addresses.
        const second = TrezorConnect.getAddress({
            path: "m/49'/0'/0'/0/0",
            coin: 'btc',
        });

        await device.disableSynchronization();
        await waitForVisible(by.id('@popup/confirm-addresses'));
        await waitFor(element(by.id('@popup/deeplink-info')))
            .not.toExist()
            .withTimeout(2000);
        await element(by.id('@popup/confirm-addresses')).tap();

        await device.enableSynchronization();
        await TrezorUserEnvLink.pressYes();
        jestExpect(await second).toMatchObject({ success: true });
    });

    it('offers "Always allow" for a callback origin without a host', async () => {
        await initTrezorConnect('myapp:///connect');
        const pending = TrezorConnect.getAddress({
            path: "m/49'/0'/0'/0/0",
            coin: 'btc',
        }).catch(error => error);

        await waitForVisible(by.id('@popup/deeplink-info'));

        // A deeplink declares its callback URL, and Expo's Linking.createURL leaves only the scheme;
        // that is still the identity the user can remember.
        await waitForVisible(by.id('@popup/remember'));

        await TrezorConnect.cancel();
        await pending;
        await element(by.id('@popup/close')).tap();
    });

    it('does not offer "Always allow" for an unestablished callback origin', async () => {
        await initTrezorConnect('http://*.example.com/connect');
        const pending = TrezorConnect.getAddress({
            path: "m/49'/0'/0'/0/0",
            coin: 'btc',
        }).catch(error => error);

        await waitForVisible(by.id('@popup/deeplink-info'));
        await waitFor(element(by.id('@popup/remember')))
            .not.toExist()
            .withTimeout(2000);

        await TrezorConnect.cancel();
        await pending;
        await element(by.id('@popup/close')).tap();
    });

    it('Handle Cardano deeplink — permission grant enables derive_cardano', async () => {
        // The preloaded wallet enables only BTC, so 'ada' is NOT in Connect's init-seeded enabled
        // set. Cardano derivation here depends entirely on the permission grant being projected
        // into Connect's enabledNetworks by the shared connect-popup call thunk — the regression
        // guard for the native deeplink path. Without that projection the session is created
        // without derive_cardano and the call fails.
        const promise = TrezorConnect.cardanoGetAddress({
            addressParameters: {
                addressType: PROTO.CardanoAddressType.BYRON,
                path: "m/44'/1815'/0'/0/0",
            },
            protocolMagic: CARDANO.PROTOCOL_MAGICS.mainnet,
            networkId: CARDANO.NETWORK_IDS.mainnet,
        });

        await waitForVisible(by.id('@popup/deeplink-info'));

        // Skip waiting for Reanimated animations.
        await device.disableSynchronization();

        const permissionButton = element(by.id('@popup/call-device'));
        await waitForVisible(permissionButton);
        await permissionButton.tap();

        const confirmButton = element(by.id('@popup/confirm-addresses'));
        await waitForVisible(confirmButton);
        await confirmButton.tap();

        await device.enableSynchronization();
        await TrezorUserEnvLink.pressYes();

        const response = await promise;

        jestExpect(response).toEqual({
            success: true,
            id: jestExpect.any(String),
            payload: jestExpect.objectContaining({
                address: jestExpect.any(String),
            }),
        });
    });
});
