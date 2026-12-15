import { createNativeReadDevicePresenceSignals } from './createNativeReadDevicePresenceSignals';

const mockGetCalendars = jest.fn<{ timeZone: string | null }[], []>();

jest.mock('expo-localization', () => ({
    getCalendars: () => mockGetCalendars(),
    getLocales: () => [{ regionCode: 'AU' }],
}));

describe(createNativeReadDevicePresenceSignals.name, () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('reads the calendar time zone and the locale regions', async () => {
        mockGetCalendars.mockReturnValue([{ timeZone: 'Australia/Sydney' }]);

        expect(await createNativeReadDevicePresenceSignals()(null)).toEqual({
            timeZone: 'Australia/Sydney',
            primaryRegion: 'AU',
            secondaryRegions: [],
        });
    });

    it.each([
        ['the calendar has no time zone', [{ timeZone: null }]],
        ['there is no calendar', []],
    ])('falls back to the Intl time zone when %s', async (_description, calendars) => {
        mockGetCalendars.mockReturnValue(calendars);
        jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
            ...new Intl.DateTimeFormat().resolvedOptions(),
            timeZone: 'Europe/Prague',
        });

        expect(await createNativeReadDevicePresenceSignals()(null)).toMatchObject({
            timeZone: 'Europe/Prague',
        });
    });
});
