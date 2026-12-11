import type { StakingStepParams } from '@suite-common/earn-staking-common';
import type { QueryClient } from '@suite-common/react-query';
import { type TransactionsRootState, selectAccountTransactions } from '@suite-common/wallet-core';

import { getCachedStakingProductInfo } from '../state/stakingProductInfoQuery';
import type { StakingStepContext } from '../state/stakingSessionSelectors';

type GetStakingStepParamsParams = {
    state: TransactionsRootState;
    context: StakingStepContext;
    queryClient: QueryClient;
};

export const getStakingStepParams = ({
    state,
    context,
    queryClient,
}: GetStakingStepParamsParams): StakingStepParams => ({
    account: context.account,
    plan: context.session.plan,
    step: context.planStep,
    transactions: selectAccountTransactions(state, context.account.key),
    productInfo: getCachedStakingProductInfo(queryClient, context.session.plan.productId),
});
