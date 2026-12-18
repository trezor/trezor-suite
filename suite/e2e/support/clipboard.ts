import { type ElectronApplication, type Page, expect } from '@playwright/test';

import { step } from './common';

export class ClipboardFixture {
    constructor(
        private readonly page: Page,
        private readonly electronApp: ElectronApplication | undefined,
    ) {}

    @step()
    read() {
        // Suite desktop lets its page write to the clipboard but not read it, so read it in the main process.
        if (this.electronApp) {
            return this.electronApp.evaluate(({ clipboard }) => clipboard.readText());
        }

        return this.page.evaluate(() => navigator.clipboard.readText());
    }

    @step()
    async expectText(expected: string) {
        await expect.poll(() => this.read()).toBe(expected);
    }

    // The clipboard is shared beyond the test (browser process on web, X server on desktop),
    // so clear it to protect tests from values left behind by a previous test.
    @step()
    async clear() {
        if (this.electronApp) {
            await this.electronApp.evaluate(({ clipboard }) => clipboard.writeText(''));

            return;
        }

        await this.page.evaluate(() => navigator.clipboard.writeText(''));
    }
}
