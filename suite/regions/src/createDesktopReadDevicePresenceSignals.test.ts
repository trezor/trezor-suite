import { type SystemLocale } from '@suite/desktop-app-api';
import { type DevicePresenceSignals } from '@suite-common/geolocation';
import { mock } from '@trezor/dependency-injection';
import { isLinux } from '@trezor/env-utils';

import { createDesktopReadDevicePresenceSignals } from './createDesktopReadDevicePresenceSignals';

jest.mock('@trezor/env-utils', () => ({
    ...jest.requireActual('@trezor/env-utils'),
    isLinux: jest.fn(),
}));

const PRAGUE_CZ: DevicePresenceSignals = {
    timeZone: 'Europe/Prague',
    primaryRegion: 'CZ',
    secondaryRegions: [],
};

const readDevicePresenceSignals = (
    getSystemLocale: () => Promise<SystemLocale>,
    previous: DevicePresenceSignals | null,
) =>
    createDesktopReadDevicePresenceSignals({
        desktopApi: { getSystemLocale: mock(getSystemLocale) },
    })(previous);

describe(createDesktopReadDevicePresenceSignals.name, () => {
    beforeEach(() => {
        jest.mocked(isLinux).mockReturnValue(false);
        jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
            ...new Intl.DateTimeFormat().resolvedOptions(),
            timeZone: 'Australia/Sydney',
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('reads the time zone and the OS region', async () => {
        expect(
            await readDevicePresenceSignals(
                () => Promise.resolve({ regionCode: 'AU', preferredLanguages: ['de-DE'] }),
                null,
            ),
        ).toEqual({ timeZone: 'Australia/Sydney', primaryRegion: 'AU', secondaryRegions: [] });
    });

    it.each([
        [true, { primaryRegion: null, secondaryRegions: ['DE'] }],
        [false, { primaryRegion: 'US', secondaryRegions: [] }],
    ] as const)(
        'treats the US OS region as the default when isLinux is %s',
        async (isLinuxPlatform, expected) => {
            jest.mocked(isLinux).mockReturnValue(isLinuxPlatform);

            expect(
                await readDevicePresenceSignals(
                    () =>
                        Promise.resolve({
                            regionCode: 'US',
                            preferredLanguages: ['en_US.UTF-8', 'de-DE'],
                        }),
                    null,
                ),
            ).toEqual({ timeZone: 'Australia/Sydney', ...expected });
        },
    );

    it.each([
        ['the system locale request fails', () => Promise.reject(new Error('IPC error'))],
        ['the system locale is missing', () => Promise.resolve(undefined as never)],
    ])(
        'updates the time zone and keeps the previous regions when %s',
        async (_description, getSystemLocale) => {
            expect(await readDevicePresenceSignals(getSystemLocale, PRAGUE_CZ)).toEqual({
                ...PRAGUE_CZ,
                timeZone: 'Australia/Sydney',
            });
        },
    );

    it('returns only the time zone when the system locale fails before any region is known', async () => {
        expect(
            await readDevicePresenceSignals(() => Promise.reject(new Error('IPC error')), null),
        ).toEqual({ timeZone: 'Australia/Sydney', primaryRegion: null, secondaryRegions: [] });
    });
});
