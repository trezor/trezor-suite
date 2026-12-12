import { useCallback, useState } from 'react';

import { type FeeEstimationFailure } from '@suite-common/analytics';

type FeeEstimationError = {
    contextKey: string;
    feeFailure?: FeeEstimationFailure;
};

export const useEarnFeeEstimationError = (contextKey: string) => {
    const [error, setError] = useState<FeeEstimationError | null>(null);
    const currentError = error?.contextKey === contextKey ? error : null;
    const setHasFeeEstimationError = useCallback(
        (hasError: boolean) => setError(hasError ? { contextKey } : null),
        [contextKey],
    );
    const setFeeEstimationFailure = useCallback(
        (feeFailure: FeeEstimationFailure) => setError({ contextKey, feeFailure }),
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
        setFeeEstimationFailure,
    };
};
