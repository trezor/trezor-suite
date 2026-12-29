import {
    ComprehensivelySanctionedCountryCodes,
    OfacSanctionedCountryCodes,
} from '@suite-common/geolocation';

import { nonSanctionedRegional, regional } from './regional';

describe('Regional', () => {
    describe('getCountryOptionWithWorldwideFallback', () => {
        it('should return country option for existing country', () => {
            expect(regional.getCountryOptionWithWorldwideFallback('DE')).toEqual({
                codeAlpha3: 'DEU',
                flag: '🇩🇪',
                label: '🇩🇪 Germany',
                name: 'Germany',
                shortLabel: '🇩🇪 DEU',
                value: 'DE',
            });
        });

        it('should fallback to worldwide for non-existing country', () => {
            expect(regional.getCountryOptionWithWorldwideFallback('test')).toEqual({
                codeAlpha3: 'unknown',
                flag: '🌍',
                label: '🌍 Worldwide',
                name: 'Worldwide',
                shortLabel: '🌍 Worldwide',
                value: 'unknown',
            });
        });
    });

    describe('nonSanctionedRegional', () => {
        it('should not contain sanctioned countries', () => {
            const sanctionedCountryCodes = [
                ...ComprehensivelySanctionedCountryCodes,
                ...OfacSanctionedCountryCodes,
            ];
            const hasSanctionedCountries = nonSanctionedRegional.countriesOptions.some(
                ({ value }) => sanctionedCountryCodes.includes(value),
            );

            expect(nonSanctionedRegional.countriesOptions.length).toBeGreaterThan(0);
            expect(hasSanctionedCountries).toBe(false);
        });
    });
});
