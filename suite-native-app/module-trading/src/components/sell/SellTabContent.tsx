import { QueryBoundary } from '@suite-common/react-query';
import { useTradingInfoCatalogQuery, useTradingSellCatalogQuery } from '@suite-common/trading';
import { ServerOffline } from '@suite-native/trading-atoms';

import { SellForm } from './SellForm';
import { SellFormContextProvider } from './SellFormContextProvider';
import { TradingFormSkeleton } from '../general/TradingFormSkeleton';

export const SellTabContent = () => {
    const infoCatalogQuery = useTradingInfoCatalogQuery();
    const sellCatalogQuery = useTradingSellCatalogQuery();

    return (
        <QueryBoundary
            queries={[infoCatalogQuery, sellCatalogQuery]}
            pendingFallback={<TradingFormSkeleton hasResidenceField />}
            renderError={retry => <ServerOffline onRetryPress={retry} />}
        >
            <SellFormContextProvider>
                <SellForm />
            </SellFormContextProvider>
        </QueryBoundary>
    );
};
