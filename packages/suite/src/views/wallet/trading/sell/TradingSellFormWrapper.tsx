import { useSelector } from 'react-redux';

import { selectIsDebugModeActive } from '@suite/debug';
import { TradingSellForm } from '@suite/trading';
import { useTradingInfoCatalogQuery, useTradingSellCatalogQuery } from '@suite-common/trading';

import { TradingCatalogBoundary } from '#src/views/wallet/trading/common/TradingCatalogBoundary/TradingCatalogBoundary';

import { TradingSellForm as LegacyTradingSellForm } from './TradingSellForm';

export const TradingSellFormWrapper = () => {
    const isDebugModeActive = useSelector(selectIsDebugModeActive);
    const infoCatalogQuery = useTradingInfoCatalogQuery();
    const sellCatalogQuery = useTradingSellCatalogQuery();

    return (
        <TradingCatalogBoundary catalogQueries={[infoCatalogQuery, sellCatalogQuery]}>
            {isDebugModeActive ? <TradingSellForm /> : <LegacyTradingSellForm />}
        </TradingCatalogBoundary>
    );
};
