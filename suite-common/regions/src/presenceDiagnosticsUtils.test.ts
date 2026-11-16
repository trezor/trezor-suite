import { type GeolocationState, geolocationInitialState } from '@suite-common/geolocation';
import { Feature } from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';

import { getPresenceDiagnosticsRows } from './presenceDiagnosticsUtils';
import { selectPresenceDiagnostics } from './regionsSelectors';

const domain = Feature.regions.presenceRestriction;

const IP_DE_LONDON_CZ: GeolocationState = {
    ...geolocationInitialState,
    countryCode: 'DE',
    countryCodeFetch: { status: 'success', timestamp: 0 },
    deviceSignals: { timeZone: 'Europe/London', primaryRegion: 'CZ', secondaryRegions: [] },
};

const createState = (
    geolocation: GeolocationState,
    flag?: boolean,
    payload?: Record<string, unknown>,
) => ({
    messageSystem: mockMessageSystemStateWithFeatureFlags(
        flag === undefined ? {} : { [domain]: flag },
        { [domain]: payload },
    ),
    geolocation,
});

const getRows = (state: ReturnType<typeof createState>) =>
    Object.fromEntries(
        getPresenceDiagnosticsRows(selectPresenceDiagnostics(state)).map(({ label, value }) => [
            label,
            value,
        ]),
    );

describe(getPresenceDiagnosticsRows.name, () => {
    it('describes the restriction, the signals and the most likely country', () => {
        expect(getRows(createState(IP_DE_LONDON_CZ, true, { countries: ['DE'] }))).toEqual({
            Restricted: 'yes (DE 0.500 ≥ 0.499, weak)',
            Signals: 'IP DE | time zone Europe/London (GB) | region CZ',
            'Most likely country': 'DE (DE 0.500, GB 0.029, CZ 0.008)',
        });
    });

    it('names the threshold an unrestricted estimate stays below', () => {
        expect(getRows(createState(IP_DE_LONDON_CZ, true, { countries: ['GB'] })).Restricted).toBe(
            'no (GB 0.029 < 0.499, weak)',
        );
    });

    it.each([
        ['the flag is off', false, { countries: ['DE'] }, 'no (flag off)'],
        ['no country is configured', true, { countries: [] }, 'no (no countries)'],
    ])('explains why nothing is evaluated when %s', (_description, flag, payload, restricted) => {
        expect(getRows(createState(IP_DE_LONDON_CZ, flag, payload)).Restricted).toBe(restricted);
    });

    it('describes missing signals', () => {
        expect(getRows(createState(geolocationInitialState, true, { countries: ['DE'] }))).toEqual({
            Restricted: 'no (DE, evidence none)',
            Signals: 'IP not fetched yet | time zone missing | region none',
            'Most likely country': 'no signal',
        });
    });

    it.each([
        ['the last known IP', 'DE', 'IP DE'],
        ['no IP yet', null, 'IP missing'],
    ] as const)(
        'shows %s after a failed fetch and secondary regions',
        (_description, countryCode, ip) => {
            const geolocation: GeolocationState = {
                ...geolocationInitialState,
                countryCode,
                countryCodeFetch: { status: 'failed', timestamp: 0 },
                deviceSignals: {
                    timeZone: 'UTC',
                    primaryRegion: null,
                    secondaryRegions: ['DE', 'AT'],
                },
            };

            expect(getRows(createState(geolocation)).Signals).toBe(
                `${ip} (last fetch failed at 1970-01-01T00:00:00.000Z) | time zone UTC (no country) | region none, secondary DE, AT`,
            );
        },
    );
});
