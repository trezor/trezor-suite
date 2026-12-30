import { useSellFormCompose, useSellFormQuote } from '@suite-common/trading';

import { FeeEstimateErrorBanner } from '../../../components/FeeEstimateErrorBanner/FeeEstimateErrorBanner';

export const SellFeeEstimateError = () => {
    const { quote } = useSellFormQuote();
    const { error, hasFailed, isComposing, retry } = useSellFormCompose();

    if (!hasFailed || error || isComposing || !quote) {
        return null;
    }

    const handleRetry = () => {
        void retry();
    };

    return <FeeEstimateErrorBanner onRetry={handleRetry} />;
};
