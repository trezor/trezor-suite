import { QueryBoundary } from '@suite-common/react-query';
import { useTradingExchangeCatalogQuery, useTradingInfoCatalogQuery } from '@suite-common/trading';
import { ServerOffline } from '@suite-native/trading-atoms';

import { EXCHANGE_SEND_SECTION_BOTTOM_SPACING } from './ExchangeCard';
import { ExchangeForm } from './ExchangeForm';
import { ExchangeFormContextProvider } from './ExchangeFormContextProvider';
import { TradingFormSkeleton } from '../general/TradingFormSkeleton';

export const ExchangeTabContent = () => {
    const infoCatalogQuery = useTradingInfoCatalogQuery();
    const exchangeCatalogQuery = useTradingExchangeCatalogQuery();

    return (
        <QueryBoundary
            queries={[infoCatalogQuery, exchangeCatalogQuery]}
            pendingFallback={
                <TradingFormSkeleton
                    hasSecondSectionBalanceRow
                    firstSectionBottomSpacing={EXCHANGE_SEND_SECTION_BOTTOM_SPACING}
                />
            }
            renderError={retry => <ServerOffline onRetryPress={retry} />}
        >
            <ExchangeFormContextProvider>
                <ExchangeForm />
            </ExchangeFormContextProvider>
        </QueryBoundary>
    );
};
