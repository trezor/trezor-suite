import { DetailSupportBanner } from '../../../components/Detail/DetailSupportBanner';
import { useSellDetailTrade } from '../hooks/useSellDetailTrade';

export const SellDetailSupportBanner = () => {
    const { provider, providerName } = useSellDetailTrade();

    if (!provider?.supportUrl) {
        return null;
    }

    return <DetailSupportBanner providerName={providerName} supportUrl={provider.supportUrl} />;
};
