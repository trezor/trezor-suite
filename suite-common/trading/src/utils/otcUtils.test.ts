import { isOtcAvailable } from './otcUtils';
import { type TradingOTC } from '../types';

type Params = Parameters<typeof isOtcAvailable>[0];

const otcData: TradingOTC = {
    country: 'CZ',
    minFiatLimits: { eur: 100000, usd: 120000 } as TradingOTC['minFiatLimits'],
    links: [{ name: 'otc-provider', url: 'https://otc.example', allowedCountries: ['CZ'] }],
};

const params: Params = {
    otcData,
    country: 'CZ',
    fiatAmount: '100000',
    fiatCurrency: 'eur',
};

describe(isOtcAvailable.name, () => {
    it.each([
        { fiatAmount: '99999.99', expected: false },
        { fiatAmount: '100000', expected: true },
        { fiatAmount: '250000', expected: true },
    ])('compares $fiatAmount with the limit: $expected', ({ fiatAmount, expected }) => {
        expect(isOtcAvailable({ ...params, fiatAmount })).toBe(expected);
    });

    it('uses the limit of the given fiat currency', () => {
        expect(isOtcAvailable({ ...params, fiatAmount: '110000', fiatCurrency: 'usd' })).toBe(
            false,
        );
        expect(isOtcAvailable({ ...params, fiatAmount: '120000', fiatCurrency: 'USD' })).toBe(true);
    });

    it('is unavailable without a limit for the fiat currency', () => {
        expect(isOtcAvailable({ ...params, fiatCurrency: 'czk' })).toBe(false);
    });

    it('is unavailable without a provider for the country', () => {
        expect(isOtcAvailable({ ...params, country: 'DE' })).toBe(false);
    });

    it('is unavailable without an amount or OTC data', () => {
        expect(isOtcAvailable({ ...params, fiatAmount: '' })).toBe(false);
        expect(isOtcAvailable({ ...params, otcData: undefined })).toBe(false);
        expect(
            isOtcAvailable({
                ...params,
                otcData: {
                    ...otcData,
                    minFiatLimits: undefined as unknown as TradingOTC['minFiatLimits'],
                },
            }),
        ).toBe(false);
    });
});
