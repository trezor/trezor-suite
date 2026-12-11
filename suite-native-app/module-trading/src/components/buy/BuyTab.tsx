import { useRef } from 'react';
import { useSelector } from 'react-redux';

import { QueryBoundary } from '@suite-common/react-query';
import { useTradingBuyCatalogQuery, useTradingInfoCatalogQuery } from '@suite-common/trading';
import { ServerOffline } from '@suite-native/trading-atoms';
import { selectIsTradingBuyEnabled } from '@suite-native/trading-state';

import { BuyForm } from './BuyForm';
import { BuyFormContextProvider } from './BuyFormContextProvider';
import { TradingTypeDisabled } from '../general/Error/TradingTypeDisabled';
import { TradingFormSkeleton } from '../general/TradingFormSkeleton';

const BuyTabEnabled = () => {
    const infoCatalogQuery = useTradingInfoCatalogQuery();
    const buyCatalogQuery = useTradingBuyCatalogQuery();
    const wasSkeletonDisplayed = useRef(
        infoCatalogQuery.data === undefined || buyCatalogQuery.data === undefined,
    );

    return (
        <QueryBoundary
            queries={[infoCatalogQuery, buyCatalogQuery]}
            pendingFallback={<TradingFormSkeleton hasResidenceField />}
            renderError={retry => <ServerOffline onRetryPress={retry} />}
        >
            <BuyFormContextProvider>
                <BuyForm shouldAnimateEntering={wasSkeletonDisplayed.current} />
            </BuyFormContextProvider>
        </QueryBoundary>
    );
};

export const BuyTab = () => {
    const isBuyEnabled = useSelector(selectIsTradingBuyEnabled);

    if (!isBuyEnabled) {
        return <TradingTypeDisabled tradingType="buy" />;
    }

    return <BuyTabEnabled />;
};
