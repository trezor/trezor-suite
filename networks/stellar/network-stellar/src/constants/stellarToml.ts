import type { StellarAssetRef } from '../types/account';

/**
 * Where a domain publishes its `stellar.toml`.
 *
 * @see https://github.com/stellar/stellar-protocol/blob/master/ecosystem/sep-0001.md
 */
export const getStellarTomlUrl = (homeDomain: string) =>
    `https://${homeDomain}/.well-known/stellar.toml`;

/**
 * Whether a parsed `stellar.toml` lists the asset among its `CURRENCIES`, which is how an issuer
 * confirms, under its own domain, that the asset is the one it issued.
 */
export const isCurrencyListedInStellarToml = (
    stellarToml: unknown,
    { assetCode, assetIssuer }: StellarAssetRef,
): boolean => {
    if (stellarToml === null || typeof stellarToml !== 'object' || !('CURRENCIES' in stellarToml)) {
        return false;
    }

    const currencies = stellarToml.CURRENCIES;

    return (
        Array.isArray(currencies) &&
        currencies.some(
            (currency: unknown) =>
                currency !== null &&
                typeof currency === 'object' &&
                'code' in currency &&
                'issuer' in currency &&
                currency.code === assetCode &&
                currency.issuer === assetIssuer,
        )
    );
};
