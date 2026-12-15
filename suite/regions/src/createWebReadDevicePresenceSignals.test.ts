/** @jest-environment jsdom */
import { createWebReadDevicePresenceSignals } from './createWebReadDevicePresenceSignals';

describe(createWebReadDevicePresenceSignals.name, () => {
    beforeEach(() => {
        jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
            ...new Intl.DateTimeFormat().resolvedOptions(),
            timeZone: 'Australia/Sydney',
        });
        Object.defineProperty(navigator, 'languages', {
            value: ['en-AU'],
            configurable: true,
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('reads the time zone and the browser languages', async () => {
        expect(await createWebReadDevicePresenceSignals()(null)).toEqual({
            timeZone: 'Australia/Sydney',
            primaryRegion: 'AU',
            secondaryRegions: [],
        });
    });
});
