import { useSelector } from 'react-redux';

import {
    type TradingRootState,
    getStatusUrl,
    selectTradingDetailData,
    useBuyCatalogQuery,
} from '@suite-common/trading';

import { mapProviderToProviderLabel } from '../../../components/ProviderLabel/providerLabelMapper';

export const useBuyDetailTrade = () => {
    const detailTrade = useSelector(
        (state: TradingRootState) => selectTradingDetailData(state, 'buy').trade,
    );
    const trade = detailTrade?.tradeType === 'buy' ? detailTrade : undefined;
    const exchange = trade?.data.exchange;
    const { data: provider } = useBuyCatalogQuery({
        enabled: !!exchange,
        select: ({ providerInfos }) => (exchange ? providerInfos[exchange] : undefined),
    });
    const { name, logoUrl } = mapProviderToProviderLabel(provider, undefined);

    return {
        trade,
        provider,
        providerName: name ?? '',
        providerLogoUrl: logoUrl,
        statusUrl: getStatusUrl(provider, trade?.data),
    };
};
