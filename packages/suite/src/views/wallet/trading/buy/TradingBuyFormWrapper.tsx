import { TradingBuyForm } from '@suite/trading';
import { useTradingBuyCatalogQuery, useTradingInfoCatalogQuery } from '@suite-common/trading';

import { useGuideOpenNode } from '#src/hooks/guide/useGuideOpenNode';
import { DESTINATION_TAG_GUIDE_PATH } from '#src/views/wallet/send/Options/MiscNetworkOptions/DestinationTag';
import { TradingCatalogBoundary } from '#src/views/wallet/trading/common/TradingCatalogBoundary/TradingCatalogBoundary';

export const TradingBuyFormWrapper = () => {
    const { openNodeById } = useGuideOpenNode();
    const infoCatalogQuery = useTradingInfoCatalogQuery();
    const buyCatalogQuery = useTradingBuyCatalogQuery();

    return (
        <TradingCatalogBoundary catalogQueries={[infoCatalogQuery, buyCatalogQuery]}>
            <TradingBuyForm
                onOpenDestinationTagGuide={() => openNodeById(DESTINATION_TAG_GUIDE_PATH)}
            />
        </TradingCatalogBoundary>
    );
};
