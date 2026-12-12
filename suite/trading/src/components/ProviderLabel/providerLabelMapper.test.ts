import { type TradingUtilsProvidersProps, tradeApi } from '@suite-common/trading';

import { mapProviderToProviderLabel } from './providerLabelMapper';

const providers: TradingUtilsProvidersProps = {
    banxa: { logo: 'banxa.svg', companyName: 'Banxa Holdings', brandName: 'Banxa' },
    moonpay: { logo: 'moonpay.svg', companyName: 'MoonPay' },
};

describe('mapProviderToProviderLabel', () => {
    it('prefers the brand name and builds the logo URL', () => {
        expect(mapProviderToProviderLabel(providers, 'banxa')).toEqual({
            name: 'Banxa',
            logoUrl: tradeApi.getProviderLogoUrl('banxa.svg'),
        });
    });

    it('falls back to the company name', () => {
        expect(mapProviderToProviderLabel(providers, 'moonpay').name).toBe('MoonPay');
    });

    it('shows the exchange id of a provider missing from the catalog', () => {
        expect(mapProviderToProviderLabel(providers, 'unknown')).toEqual({
            name: 'unknown',
            logoUrl: undefined,
        });
    });

    it('leaves the name empty without an exchange', () => {
        expect(mapProviderToProviderLabel(providers, undefined)).toEqual({
            name: undefined,
            logoUrl: undefined,
        });
    });
});
