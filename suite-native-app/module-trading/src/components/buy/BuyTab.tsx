import { useRef } from 'react';
import { useSelector } from 'react-redux';

import { ServerOffline } from '@suite-native/trading-atoms';
import { selectIsTradingBuyEnabled } from '@suite-native/trading-state';

import { BuyForm } from './BuyForm';
import { BuyFormContextProvider } from './BuyFormContextProvider';
import { useBuyData } from '../../hooks/buy/useBuyData';
import { TradingTypeDisabled } from '../general/Error/TradingTypeDisabled';
import { TradingFormSkeleton } from '../general/TradingFormSkeleton';

const BuyTabEnabled = () => {
    const { isLoading, hasProviders, refetch } = useBuyData();
    const wasSkeletonDisplayed = useRef(!hasProviders);

    if (isLoading) {
        return <TradingFormSkeleton hasResidenceField />;
    }

    if (!hasProviders) {
        return <ServerOffline onRetryPress={refetch} />;
    }

    return (
        <BuyFormContextProvider>
            <BuyForm shouldAnimateEntering={wasSkeletonDisplayed.current} />
        </BuyFormContextProvider>
    );
};

export const BuyTab = () => {
    const isBuyEnabled = useSelector(selectIsTradingBuyEnabled);

    if (!isBuyEnabled) {
        return <TradingTypeDisabled tradingType="buy" />;
    }

    return <BuyTabEnabled />;
};
