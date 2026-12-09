import { selectStakingAccountShownProductDescriptor } from '@suite-common/earn-staking';
import {
    type StakingProductDescriptor,
    type StakingProductId,
    stakingProductIdSchema,
} from '@suite-common/earn-staking-common';

import {
    type UseStakingRouteAccountResult,
    useStakingRouteAccount,
} from '#src/components/earn/utils/useStakingRouteAccount';
import { useSelector } from '#src/hooks/suite/useSelector';

const parseRouteProductId = (value: string | undefined): StakingProductId | null => {
    const result = stakingProductIdSchema.safeParse(value);

    return result.success ? result.data : null;
};

export type UseStakingRouteProductDescriptorResult = UseStakingRouteAccountResult & {
    productId: StakingProductId | null;
    /**
     * The product the page shows, which may differ from the one the route names; null for a product
     * of another network than the account's, which cannot hold its position.
     */
    descriptor: StakingProductDescriptor | null;
};

// The route may name a product the account no longer holds, as after an update of the provider,
// so the page shows the one it resolves to and the link stays valid. Navigation picks the product
// with the same selector, so a page it opens resolves to the product the route names.
export const useStakingRouteProductDescriptor = (): UseStakingRouteProductDescriptorResult => {
    const { account, routeParams, failure } = useStakingRouteAccount();

    const productId = parseRouteProductId(routeParams?.productId);

    const descriptor = useSelector(state => {
        if (productId === null || account === undefined) return null;

        const shownDescriptor = selectStakingAccountShownProductDescriptor(
            state,
            account.key,
            productId,
        );

        return shownDescriptor?.networkSymbol === account.symbol ? shownDescriptor : null;
    });

    return { account, routeParams, failure, productId, descriptor };
};
