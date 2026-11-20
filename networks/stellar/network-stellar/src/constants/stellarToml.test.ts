import { isCurrencyListedInStellarToml } from './stellarToml';

describe(isCurrencyListedInStellarToml.name, () => {
    const usdc = {
        assetCode: 'USDC',
        assetIssuer: 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
    };

    it('finds an asset among the currencies', () => {
        expect(
            isCurrencyListedInStellarToml(
                {
                    CURRENCIES: [
                        { code: 'EURC', issuer: usdc.assetIssuer },
                        { code: 'USDC', issuer: usdc.assetIssuer, max_number: 10n ** 17n },
                    ],
                },
                usdc,
            ),
        ).toBe(true);
    });

    it.each([
        ['a currency with another issuer', { CURRENCIES: [{ code: 'USDC', issuer: 'GOTHER' }] }],
        ['no currencies', { DOCUMENTATION: { ORG_NAME: 'Centre' } }],
        ['currencies that are not a list', { CURRENCIES: { code: 'USDC' } }],
        ['currencies that are not tables', { CURRENCIES: ['USDC'] }],
        ['a document that is not a table', 'USDC'],
        ['no document', undefined],
    ])('does not find an asset in %s', (_description, stellarToml) => {
        expect(isCurrencyListedInStellarToml(stellarToml, usdc)).toBe(false);
    });
});
