import { selectResolvedStakingProductDescriptor } from '@suite-common/earn-staking';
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
    /** The product the page shows, which may differ from the one the route names. */
    descriptor: StakingProductDescriptor | null;
};

// The route may name a product the account no longer holds, as after an update of the provider,
// so the page shows the one it resolves to and the link stays valid.
export const useStakingRouteProductDescriptor = (): UseStakingRouteProductDescriptorResult => {
    const { account, routeParams, failure } = useStakingRouteAccount();

    const productId = parseRouteProductId(routeParams?.productId);

    const descriptor = useSelector(state =>
        productId === null || account === undefined
            ? null
            : selectResolvedStakingProductDescriptor(state, account.key, productId),
    );

    return { account, routeParams, failure, productId, descriptor };
};
