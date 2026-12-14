import { useCallback, useState } from 'react';

import { type StakingFeeFailure } from '@suite-common/analytics';

type FeeEstimationError = {
    contextKey: string;
    feeFailure?: StakingFeeFailure;
};

export const useEarnFeeEstimationError = (contextKey: string) => {
    const [error, setError] = useState<FeeEstimationError | null>(null);
    const currentError = error?.contextKey === contextKey ? error : null;
    const setHasFeeEstimationError = useCallback(
        (hasError: boolean, feeFailure?: StakingFeeFailure) =>
            setError(hasError ? { contextKey, feeFailure } : null),
        [contextKey],
    );
    const [feeEstimationRetryKey, setFeeEstimationRetryKey] = useState(0);

    const retryFeeEstimation = useCallback(() => {
        setError(null);
        setFeeEstimationRetryKey(currentKey => currentKey + 1);
    }, []);

    return {
        feeEstimationRetryKey,
        hasFeeEstimationError: !!currentError,
        feeFailure: currentError?.feeFailure,
        retryFeeEstimation,
        setHasFeeEstimationError,
    };
};
