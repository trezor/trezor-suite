import { useSelector } from 'react-redux';

import { selectSelectedBuyProviderId, useBuyCatalogQuery } from '@suite-common/trading';

import { mapProviderToProviderLabel } from '../../../components/ProviderLabel/providerLabelMapper';

export const useSelectedBuyProvider = () => {
    const providerId = useSelector(selectSelectedBuyProviderId);
    const { data: provider } = useBuyCatalogQuery({
        enabled: !!providerId,
        select: ({ providerInfos }) => (providerId ? providerInfos[providerId] : undefined),
    });
    const { logoUrl } = mapProviderToProviderLabel(provider, providerId);

    return {
        name: provider?.companyName ?? providerId ?? '',
        companyName: provider?.companyName,
        logoUrl,
        termsUrl: provider?.termsUrl,
        isLoading: !!providerId && !provider,
    };
};
