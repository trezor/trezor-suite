import { type TradingUtilsProvidersProps, tradeApi } from '@suite-common/trading';

export type ProviderLabelValues = {
    name: string | undefined;
    logoUrl: string | undefined;
};

export const mapProviderToProviderLabel = (
    provider: TradingUtilsProvidersProps[string] | undefined,
    providerId: string | undefined,
): ProviderLabelValues => ({
    name: provider?.brandName ?? provider?.companyName ?? providerId,
    logoUrl: provider?.logo ? tradeApi.getProviderLogoUrl(provider.logo) : undefined,
});
