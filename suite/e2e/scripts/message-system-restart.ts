// Run with tsx after building desktop main and UI with TEST_BUILD=true.
import type { ElectronApplication, Page } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

// eslint-disable-next-line local-rules/no-package-deep-imports -- Use the signed fixture without importing React in the test driver.
import { jws } from '@suite-common/message-system/files/config.v1';
// eslint-disable-next-line local-rules/no-package-deep-imports -- Load only the signed fixture in the test driver.
import { validJwsWithSequence10 } from '@suite-common/message-system/src/__fixtures__/messageSystemActions';

import { launchSuiteElectronApp } from '../support/electron';
import { IndexedDbFixture } from '../support/indexedDb';
import { AnalyticsSection } from '../support/pageObjects/analyticsSection';

const profile = () => mkdtemp(path.join(tmpdir(), 'suite-restart-')).then(dir => realpath(dir));
type RunParams = { dir: string; offlineMode: boolean; hidden?: boolean };
const run = async (
    { dir, offlineMode, hidden }: RunParams,
    check: (app: ElectronApplication) => Promise<void>,
) => {
    const app = await launchSuiteElectronApp({
        bridgeDaemon: hidden ? 'without-ui' : 'with-ui',
        artefactFolder: dir,
        userDataDir: dir,
        keepUserData: true,
        offlineMode,
        skipVideoRecording: true,
        viewport: { width: 1280, height: 800 },
    });
    try {
        assert.equal(await app.evaluate(({ app: electron }) => electron.getPath('userData')), dir);
        await check(app);
    } finally {
        await app.close();
    }
};

const mockDownload = (app: ElectronApplication, body: string) =>
    app.evaluateHandle(({ session }, value) => {
        let notify: () => void;
        const first = new Promise<void>(resolve => {
            notify = resolve;
        });
        const calls = { count: 0, first };
        const target = session.defaultSession;
        const fetch = target.fetch.bind(target);
        target.fetch = (url, options) => {
            if (typeof url === 'string' && url.endsWith('/config.v1.jws')) {
                calls.count++;
                notify();

                return Promise.resolve(new Response(value));
            }

            return fetch(url, options);
        };

        return calls;
    }, body);

const reconnect = (app: ElectronApplication) =>
    app.evaluate(({ powerMonitor }) => {
        process.argv = process.argv.filter(arg => arg !== '--offline-mode');
        powerMonitor.emit('resume');
    });

const waitForSignedConfig = async (page: Page, signedConfig: string) => {
    await page.waitForFunction(
        value =>
            window.store?.getState().suiteLifecycle.lifecycle.status === 'ready' &&
            window.store.getState().messageSystem.signedConfig === value,
        signedConfig,
    );
    await new IndexedDbFixture(page).expectValue({
        dbName: 'trezor-suite',
        storeName: 'messageSystem',
        key: 'suite',
        valuePath: 'signedConfig',
        expectedValue: signedConfig,
    });
};

// Simulate skipping the signed-cache release without touching any other profile data.
const seedLegacyRestriction = (page: Page) =>
    page.evaluate(async () => {
        await new Promise<void>((resolve, reject) => {
            const request = indexedDB.open('trezor-suite');
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                const db = request.result;
                const tx = db.transaction('messageSystem', 'readwrite');
                tx.oncomplete = () => {
                    db.close();
                    resolve();
                };
                tx.onabort = () => {
                    db.close();
                    reject(tx.error);
                };
                tx.objectStore('messageSystem').put(
                    {
                        currentSequence: 10,
                        configSource: 'remote',
                        dismissedMessages: {},
                        config: {
                            version: 1,
                            sequence: 10,
                            timestamp: '2021-03-03T03:48:16Z',
                            actions: [
                                {
                                    conditions: [{}],
                                    message: {
                                        id: 'legacy-block',
                                        priority: 1,
                                        dismissible: false,
                                        category: 'feature',
                                        variant: 'info',
                                        content: { en: '', es: '', cs: '', de: '', fr: '', pt: '' },
                                        feature: [{ domain: 'trading.buy', flag: false }],
                                    },
                                },
                            ],
                        },
                    },
                    'suite',
                );
            };
        });
    });

const waitForLegacyRestriction = (page: Page) =>
    page.waitForFunction(() =>
        window.store?.getState().messageSystem.validMessages.feature.includes('legacy-block'),
    );

const restart = async () => {
    const dir = await profile();
    try {
        await run({ dir, offlineMode: false }, async app => {
            const calls = await mockDownload(app, validJwsWithSequence10);
            const page = await app.firstWindow();
            const analytics = new AnalyticsSection(page);
            await analytics.continueButton.waitFor();
            assert.equal(await calls.evaluate(value => value.count), 0);
            await analytics.continueButton.click();
            await waitForSignedConfig(page, validJwsWithSequence10);
            assert.equal(await calls.evaluate(value => value.count), 1);
        });
        await run({ dir, offlineMode: true }, async app => {
            const page = await app.firstWindow();
            await waitForSignedConfig(page, validJwsWithSequence10);
            const calls = await mockDownload(app, jws);
            await reconnect(app);
            await waitForSignedConfig(page, jws);
            assert.equal(await calls.evaluate(value => value.count), 1);
        });
        await run({ dir, offlineMode: true, hidden: true }, async app => {
            const calls = await mockDownload(app, jws);
            await reconnect(app);
            await calls.evaluate(value =>
                Promise.race([
                    value.first,
                    new Promise((_, reject) =>
                        setTimeout(() => reject(new Error('No background request')), 10000),
                    ),
                ]),
            );
            assert.equal(app.windows().length, 0);
            const saved = JSON.parse(await readFile(path.join(dir, 'config.json'), 'utf8'));
            assert.equal(saved.messageSystem.seed.signedConfig, jws);
        });
        await run({ dir, offlineMode: true }, async app => {
            const page = await app.firstWindow();
            await waitForSignedConfig(page, jws);
            await seedLegacyRestriction(page);
            await page.evaluate(() => Reflect.get(window, 'desktopApi').resetMessageSystem());
        });
        await run({ dir, offlineMode: true }, async app => {
            await waitForLegacyRestriction(await app.firstWindow());
        });
        await run({ dir, offlineMode: true }, async app => {
            const page = await app.firstWindow();
            await waitForLegacyRestriction(page);
            const saved = JSON.parse(await readFile(path.join(dir, 'config.json'), 'utf8'));
            assert.equal(saved.messageSystem.seed.currentSequence, 10);
            assert.equal(saved.messageSystem.seed.signedConfig, undefined);
            assert.equal(saved.messageSystem.seed.config, undefined);
            await mockDownload(app, validJwsWithSequence10);
            await reconnect(app);
            await waitForSignedConfig(page, validJwsWithSequence10);
            assert.deepEqual(
                await page.evaluate(
                    () => window.store.getState().messageSystem.validMessages.feature,
                ),
                [],
            );
        });
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
};

void restart();
