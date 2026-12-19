import { DetailSupportBanner } from '../../../components/Detail/DetailSupportBanner';
import { useBuyDetailTrade } from '../hooks/useBuyDetailTrade';

export const BuyDetailSupportBanner = () => {
    const { provider, providerName } = useBuyDetailTrade();

    if (!provider?.supportUrl) {
        return null;
    }

    return <DetailSupportBanner providerName={providerName} supportUrl={provider.supportUrl} />;
};
