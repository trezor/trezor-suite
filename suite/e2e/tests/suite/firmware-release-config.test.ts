import { type FirmwareReleaseConfig } from '@trezor/device-utils';
import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const FIRMWARE_BASE_URL = 'https://data.trezor.io';
const CONFIG_URL = `${FIRMWARE_BASE_URL}/firmware/config/releases.v1.json`;

const getReleaseUrls = (jws: string) => {
    const [, payload] = jws.split('.');
    if (!payload) {
        throw new Error('The firmware release config is not a JWS');
    }
    const config: FirmwareReleaseConfig = JSON.parse(Buffer.from(payload, 'base64url').toString());

    return Object.values(config.releases)
        .flatMap(modelReleases => Object.values(modelReleases))
        .map(({ releasePath }) => `${FIRMWARE_BASE_URL}/${releasePath}`);
};

test.describe('Firmware release config', { tag: ['@noDevice', '@webOnly', '@optional'] }, () => {
    test(
        'Suite accepts the production firmware release config',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verify that Suite accepts the signed production firmware release config and loads every release it lists.',
                category: TestCategory.General,
                priority: TestPriority.Medium,
                stream: TestStream.Firmware,
            }),
        },
        async ({ page, analyticsSection }) => {
            const statuses = new Map<string, number>();
            page.on('response', response => statuses.set(response.url(), response.status()));
            const configResponsePromise = page.waitForResponse(CONFIG_URL);

            await analyticsSection.continueButton.click();

            const configResponse = await configResponsePromise;
            expect(configResponse.status()).toBe(200);
            const { jws } = (await configResponse.json()) as { jws: string };
            const releaseUrls = getReleaseUrls(jws);

            await expect(() => {
                expect(
                    Object.fromEntries(releaseUrls.map(url => [url, statuses.get(url)])),
                ).toEqual(Object.fromEntries(releaseUrls.map(url => [url, 200])));
            }).toPass({ timeout: 30_000 });
        },
    );
});
