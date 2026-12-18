import { type CryptoId, type FiatCurrencyCode } from 'invity-api';

export type ProviderCatalog<TProvider> = {
    providerInfos: Record<string, TProvider>;
    supportedFiatCurrencies: Set<FiatCurrencyCode>;
    supportedCryptoCurrencies: Set<CryptoId>;
};

export const getProviderCatalog = <TProvider extends { name: string; tradedCoins: CryptoId[] }>(
    providers: TProvider[],
    getFiatCurrencies: (provider: TProvider) => string[],
): ProviderCatalog<TProvider> => {
    const providerInfos: Record<string, TProvider> = {};
    const supportedFiatCurrencies = new Set<FiatCurrencyCode>();
    const supportedCryptoCurrencies = new Set<CryptoId>();

    providers.forEach(provider => {
        providerInfos[provider.name] = provider;
        getFiatCurrencies(provider).forEach(currency =>
            supportedFiatCurrencies.add(currency.toLowerCase() as FiatCurrencyCode),
        );
        provider.tradedCoins.forEach(cryptoId => supportedCryptoCurrencies.add(cryptoId));
    });

    return { providerInfos, supportedFiatCurrencies, supportedCryptoCurrencies };
};
