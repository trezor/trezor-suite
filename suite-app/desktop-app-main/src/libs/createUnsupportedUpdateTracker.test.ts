import type { UpdateInfo } from 'electron-updater';

import { createUnsupportedUpdateTracker } from './createUnsupportedUpdateTracker';

const updateInfo: UpdateInfo = {
    version: '26.12.0',
    releaseDate: '2026-12-01T00:00:00.000Z',
    files: [],
    path: 'Trezor-Suite-26.12.0-mac-arm64.zip',
    sha512: 'sha512',
    minimumSystemVersion: '22.0.0',
};

describe(createUnsupportedUpdateTracker.name, () => {
    it('remembers the update the OS does not support', async () => {
        const tracker = createUnsupportedUpdateTracker(() => false);

        await expect(tracker.isUpdateSupported(updateInfo)).resolves.toBe(false);
        expect(tracker.getUnsupportedUpdate()).toBe(updateInfo);
    });

    it('forgets the unsupported update once a later update is supported', async () => {
        let isSupported = false;
        const tracker = createUnsupportedUpdateTracker(() => Promise.resolve(isSupported));

        await tracker.isUpdateSupported(updateInfo);
        isSupported = true;

        await expect(tracker.isUpdateSupported(updateInfo)).resolves.toBe(true);
        expect(tracker.getUnsupportedUpdate()).toBeUndefined();
    });

    it('forgets the unsupported update on reset', async () => {
        const tracker = createUnsupportedUpdateTracker(() => false);

        await tracker.isUpdateSupported(updateInfo);
        tracker.reset();

        expect(tracker.getUnsupportedUpdate()).toBeUndefined();
    });
});
