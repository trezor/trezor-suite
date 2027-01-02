import {
    EarnAnchor,
    getEarnYieldRowAnchor,
    isEarnYieldRowAnchor,
    selectRouterAnchor,
    useAnchor,
} from '@suite/router';
import { type YieldPromoListItem } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

type UseEarnYieldSectionAnchorParams = {
    opportunities: readonly YieldPromoListItem[];
    isLoading: boolean;
    isError: boolean;
};

// A yield badge anchors at the row of its vault, which scrolls to and highlights itself. The
// section answers for that anchor and scrolls itself into view when the row is not rendered.
export const useEarnYieldSectionAnchor = ({
    opportunities,
    isLoading,
    isError,
}: UseEarnYieldSectionAnchorParams) => {
    const routerAnchor = useSelector(selectRouterAnchor);

    const hasAnchoredRow =
        !isError &&
        opportunities.some(({ yieldId }) => getEarnYieldRowAnchor(yieldId) === routerAnchor);
    const shouldAnswerRowAnchor =
        isEarnYieldRowAnchor(routerAnchor) && !isLoading && !hasAnchoredRow;

    return useAnchor(shouldAnswerRowAnchor && routerAnchor ? routerAnchor : EarnAnchor.Yield);
};
