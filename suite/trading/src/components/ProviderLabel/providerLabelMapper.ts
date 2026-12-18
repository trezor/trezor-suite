import { type TradingUtilsProvidersProps, tradeApi } from '@suite-common/trading';

export type ProviderLabelValues = {
    name: string | undefined;
    logoUrl: string | undefined;
};

export const mapProviderToProviderLabel = (
    providers: TradingUtilsProvidersProps | undefined,
    exchange: string | undefined,
): ProviderLabelValues => {
    const provider = exchange ? providers?.[exchange] : undefined;

    if (!provider) {
        return { name: exchange, logoUrl: undefined };
    }

    return {
        name: provider.brandName ?? provider.companyName,
        logoUrl: provider.logo ? tradeApi.getProviderLogoUrl(provider.logo) : undefined,
    };
};
