import { useTradingInfoCatalogQuery, useTradingSellCatalogQuery } from '@suite-common/trading';

import { TradingCatalogBoundary } from '#src/views/wallet/trading/common/TradingCatalogBoundary/TradingCatalogBoundary';

import { TradingSellForm } from './TradingSellForm';

export const TradingSellFormWrapper = () => {
    const infoCatalogQuery = useTradingInfoCatalogQuery();
    const sellCatalogQuery = useTradingSellCatalogQuery();

    return (
        <TradingCatalogBoundary catalogQueries={[infoCatalogQuery, sellCatalogQuery]}>
            <TradingSellForm />
        </TradingCatalogBoundary>
    );
};
