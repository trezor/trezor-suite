import { type TradingUtilsProvidersProps, tradeApi } from '@suite-common/trading';

import { type ProviderLabelValues } from './ProviderLabel';

export const mapProviderToProviderLabel = (
    provider: TradingUtilsProvidersProps[string] | undefined,
    providerId: string | undefined,
): ProviderLabelValues => ({
    name: provider?.brandName ?? provider?.companyName ?? providerId,
    logoUrl: provider?.logo ? tradeApi.getProviderLogoUrl(provider.logo) : undefined,
});
