import { ServerOffline } from '@suite-native/trading-atoms';

import { SellForm } from './SellForm';
import { SellFormContextProvider } from './SellFormContextProvider';
import { useSellData } from '../../hooks/sell/useSellData';
import { TradingFormSkeleton } from '../general/TradingFormSkeleton';

export const SellTabContent = () => {
    const { isLoading, hasProviders, refetch } = useSellData();

    if (isLoading) {
        return <TradingFormSkeleton hasResidenceField />;
    }

    if (!hasProviders) {
        return <ServerOffline onRetryPress={refetch} />;
    }

    return (
        <SellFormContextProvider>
            <SellForm />
        </SellFormContextProvider>
    );
};
