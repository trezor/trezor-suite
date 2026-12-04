import { type Page } from '@playwright/test';

import {
    CORE_CALL,
    CORE_CALL_CANCEL,
    POPUP,
    RESPONSE_EVENT,
    WEBEXTENSION_SUITE_WEB_CHANNEL,
} from '@trezor/connect-common';
import { TestStream } from '@trezor/e2e-utils';

import { expect, test } from '../../support/fixtures';
import { ConnectPermissionsModal } from '../../support/pageObjects/connectPermissionsModal';
import { createTestAnnotation } from '../../support/reporters/annotations';

// The caller side of the popup link, as the bootstrap iframe stamps it.
const CALLER_CHANNEL = { here: '@trezor/connect-web', peer: '@trezor/connect-popup' };
const CALL_PAYLOAD = { method: 'getAddress', path: "m/44'/0'/0'/0/0", coin: 'btc' };
const ESTABLISHED_ORIGIN = 'https://app.example';
const OTHER_ESTABLISHED_ORIGIN = 'https://other.example';
const UNESTABLISHED_ORIGINS = ['null', 'file://'];
const WEBEXTENSION_CHANNEL = {
    here: WEBEXTENSION_SUITE_WEB_CHANNEL.webextension,
    peer: WEBEXTENSION_SUITE_WEB_CHANNEL.suiteWeb,
};

type PopupMessage = {
    type: string;
    id?: number;
    origin?: string;
    channel?: typeof CALLER_CHANNEL;
    payload?: unknown;
};

type PopupDriverWindow = Window & {
    __connectMessages?: PopupMessage[];
    __connectChannel?: BroadcastChannel;
    __connectCloseCalls?: number;
};

// The popup is normally driven by connect-web through the bootstrap iframe, which refuses a real
// unestablished origin before it reaches the popup. Drive the popup link's own channel instead, so
// both kinds of origin can be exercised against the real Suite UI and storage. The bootstrap path
// itself is covered by connectPopupWeb.test.ts.
const installPopupDriver = async (page: Page) => {
    await page.addInitScript(() => {
        if (window.top !== window) return;

        const requestId = new URLSearchParams(window.location.search).get('connect-popup-req');
        if (!requestId) return;

        const driver = window as unknown as PopupDriverWindow;
        driver.__connectMessages = [];
        driver.__connectCloseCalls = 0;

        // A finished call closes the popup; keep the page so the test can start another call.
        window.close = () => {
            driver.__connectCloseCalls = (driver.__connectCloseCalls ?? 0) + 1;
        };

        driver.__connectChannel = new BroadcastChannel(`@trezor/connect-popup/${requestId}`);
        driver.__connectChannel.addEventListener('message', event => {
            driver.__connectMessages?.push(event.data);
        });
    });
};

const waitForPopupMessage = async (page: Page, type: string, id?: number) => {
    await page.waitForFunction(
        ({ type: messageType, id: messageId }) => {
            const driver = window as unknown as PopupDriverWindow;

            return driver.__connectMessages?.some(
                message =>
                    message.type === messageType &&
                    (messageId === undefined || message.id === messageId),
            );
        },
        { type, id },
        { timeout: 30_000 },
    );
};

const openPopupLink = async (page: Page, url: string, requestId: string) => {
    await page.goto(`${url}?connect-popup-req=${requestId}`);
    await waitForPopupMessage(page, POPUP.CORE_LOADED);
};

const postToPopup = (page: Page, message: PopupMessage) =>
    page.evaluate(popupMessage => {
        (window as unknown as PopupDriverWindow).__connectChannel?.postMessage(popupMessage);
    }, message);

const handshake = async (page: Page, origin: string) => {
    await postToPopup(page, {
        type: POPUP.HANDSHAKE,
        id: 1,
        origin,
        channel: CALLER_CHANNEL,
        payload: { manifest: { appName: 'E2E Dapp' }, version: '9.0.0' },
    });
    await waitForPopupMessage(page, POPUP.HANDSHAKE, 1);
};

const sendCall = (page: Page, origin: string, id: number) =>
    postToPopup(page, {
        type: CORE_CALL,
        id,
        origin,
        channel: CALLER_CHANNEL,
        payload: CALL_PAYLOAD,
    });

// The popup has already asked on the device by the time the test is done with it; withdraw the call
// so the link is idle for the next origin.
const cancelCall = async (page: Page, id: number) => {
    await postToPopup(page, {
        type: CORE_CALL_CANCEL,
        channel: CALLER_CHANNEL,
        payload: {},
    });
    await waitForPopupMessage(page, RESPONSE_EVENT, id);
};

// What connect-web's webextension transport writes into the Suite tab: the id is the extension id.
const webextensionHash = (extensionId: string, message: unknown) =>
    `#extension-id=${encodeURIComponent(extensionId)}&message=${encodeURIComponent(JSON.stringify(message))}`;

test.describe('TrezorConnect popup web - caller origin', { tag: ['@T3T1', '@webOnly'] }, () => {
    test.beforeEach(async ({ onboardingPage, context }) => {
        await onboardingPage.completeOnboarding();
        await context.grantPermissions(['storage-access']);
    });

    test(
        'a grant is remembered for an established origin and never matches another one',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Suite Web Connect: an established origin is remembered, an unestablished or different origin is asked about every time.',
                stream: TestStream.Connect,
            }),
        },
        async ({ page, url }) => {
            await installPopupDriver(page);
            const permissionsModal = new ConnectPermissionsModal(page);

            await test.step('an established origin can be remembered', async () => {
                await openPopupLink(page, url, 'established-1');
                await handshake(page, ESTABLISHED_ORIGIN);
                await sendCall(page, ESTABLISHED_ORIGIN, 2);

                await expect(permissionsModal.appName).toHaveText('E2E Dapp');
                await expect(permissionsModal.rememberCheckbox).toBeVisible();
                await permissionsModal.rememberCheckbox.click();
                await permissionsModal.confirmButton.click();
                await expect(permissionsModal.loadingHeader).toHaveText('Export Bitcoin address');

                await cancelCall(page, 2);
            });

            await test.step('the same origin is not asked again', async () => {
                await openPopupLink(page, url, 'established-2');
                await handshake(page, ESTABLISHED_ORIGIN);
                await sendCall(page, ESTABLISHED_ORIGIN, 3);

                // Reaching the loading header without a consent modal means the grant was matched.
                await expect(permissionsModal.loadingHeader).toHaveText('Export Bitcoin address');
                await expect(permissionsModal.confirmButton).toBeHidden();

                await cancelCall(page, 3);
            });

            await test.step('another established origin is asked about', async () => {
                await openPopupLink(page, url, 'established-other');
                await handshake(page, OTHER_ESTABLISHED_ORIGIN);
                await sendCall(page, OTHER_ESTABLISHED_ORIGIN, 4);

                await expect(permissionsModal.appName).toHaveText('E2E Dapp');
                await expect(permissionsModal.rememberCheckbox).toBeVisible();
                await permissionsModal.confirmButton.click();
                await expect(permissionsModal.loadingHeader).toHaveText('Export Bitcoin address');

                await cancelCall(page, 4);
            });

            for (const [index, origin] of UNESTABLISHED_ORIGINS.entries()) {
                await test.step(`an unestablished origin (${origin}) is asked about and not offered a grant`, async () => {
                    const callId = 5 + index;
                    await openPopupLink(page, url, `unestablished-${index}`);
                    await handshake(page, origin);
                    await sendCall(page, origin, callId);

                    await expect(permissionsModal.appName).toHaveText('E2E Dapp');
                    await expect(permissionsModal.rememberCheckbox).toBeHidden();
                    await permissionsModal.confirmButton.click();
                    await expect(permissionsModal.loadingHeader).toHaveText(
                        'Export Bitcoin address',
                    );

                    await cancelCall(page, callId);
                });
            }
        },
    );

    test(
        'a webextension link cannot claim a website origin',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Suite Web Connect (webextension): a claimed website origin in the hash cannot reach the consent UI.',
                stream: TestStream.Connect,
            }),
        },
        async ({ page, url }) => {
            const claimedOrigin = 'https://some-dapp.example';

            await page.goto(
                `${url}${webextensionHash(claimedOrigin, {
                    type: POPUP.HANDSHAKE,
                    id: 1,
                    channel: WEBEXTENSION_CHANNEL,
                    payload: { manifest: { appName: 'Claimed Dapp' }, version: '9.0.0' },
                })}`,
            );
            await page
                .getByTestId('@suite/menu/suite-index')
                .waitFor({ state: 'visible', timeout: 30_000 });

            await page.evaluate(
                hash => {
                    window.location.hash = hash;
                },
                webextensionHash(claimedOrigin, {
                    type: CORE_CALL,
                    id: 2,
                    channel: WEBEXTENSION_CHANNEL,
                    payload: CALL_PAYLOAD,
                }),
            );

            // Only a Chromium extension id is accepted, so the link stays idle; before that check
            // the claimed website origin became the caller and this call showed a consent modal.
            await page.waitForTimeout(2000);
            await expect(page.getByTestId('@connect-permissions-modal/app-name')).toBeHidden();
        },
    );
});
