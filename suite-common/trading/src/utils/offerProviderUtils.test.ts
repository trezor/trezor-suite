import { getOfferedProvider } from './offerProviderUtils';

describe('getOfferedProvider', () => {
    const quotes = [{ exchange: 'revolut' }, { exchange: 'banxa' }];

    it('keeps the provider while it has an offer', () => {
        expect(getOfferedProvider(quotes, 'banxa')).toBe('banxa');
    });

    it('drops the provider once it has no offer', () => {
        expect(getOfferedProvider(quotes, 'topper')).toBeUndefined();
    });

    it('keeps no provider when none is chosen', () => {
        expect(getOfferedProvider(quotes, undefined)).toBeUndefined();
    });
});
