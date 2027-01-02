import { useSelector } from 'react-redux';

import {
    selectSellFormIsAccountDataLoading,
    useSellFormCompose,
    useSellFormQuote,
} from '@suite-common/trading';

import { FeeEstimateErrorBanner } from '../../../components/FeeEstimateErrorBanner/FeeEstimateErrorBanner';

export const SellFeeEstimateError = () => {
    const { quote } = useSellFormQuote();
    const { error, hasFailed, isComposing, retry } = useSellFormCompose();
    const isAccountDataLoading = useSelector(selectSellFormIsAccountDataLoading);

    if (!hasFailed || error || isComposing || !quote || isAccountDataLoading) {
        return null;
    }

    const handleRetry = () => {
        void retry();
    };

    return <FeeEstimateErrorBanner onRetry={handleRetry} />;
};
