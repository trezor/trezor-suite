import { useTradingExchangeCatalogQuery, useTradingInfoCatalogQuery } from '@suite-common/trading';

import { type TradingExchangeFormOptions } from '#src/hooks/wallet/trading/form/exchange/useTradingExchangeForm';
import { TradingCatalogBoundary } from '#src/views/wallet/trading/common/TradingCatalogBoundary/TradingCatalogBoundary';

import { TradingExchangeForm } from './TradingExchangeForm';

type TradingExchangeFormWrapperProps = {
    options?: TradingExchangeFormOptions;
};

export const TradingExchangeFormWrapper = ({ options }: TradingExchangeFormWrapperProps) => {
    const infoCatalogQuery = useTradingInfoCatalogQuery();
    const exchangeCatalogQuery = useTradingExchangeCatalogQuery();

    return (
        <TradingCatalogBoundary catalogQueries={[infoCatalogQuery, exchangeCatalogQuery]}>
            <TradingExchangeForm options={options} />
        </TradingCatalogBoundary>
    );
};
