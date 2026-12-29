import { useCallback } from 'react';

import { useEarnReviewReaction } from './useEarnReviewReaction';
import { type EarnReviewErrorPayload, getEarnReviewErrorReaction } from '../../utils/earn/utils';

export const useHandleEarnReviewError = (navigation: { pop: () => void }) => {
    const reactToReviewError = useEarnReviewReaction(navigation);

    return useCallback(
        (payload: EarnReviewErrorPayload) =>
            reactToReviewError(getEarnReviewErrorReaction(payload)),
        [reactToReviewError],
    );
};
