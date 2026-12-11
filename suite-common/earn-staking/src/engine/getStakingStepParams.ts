import type { StakingStepParams } from '@suite-common/earn-staking-common';
import type { QueryClient } from '@suite-common/react-query';
import {
    type AccountsRootState,
    type TransactionsRootState,
    selectAccountByKey,
    selectAccountTransactions,
} from '@suite-common/wallet-core';

import { getCachedStakingProductInfo } from '../state/stakingProductInfoQuery';
import type { StakingStepContext } from '../state/stakingSessionSelectors';

type GetStakingStepParamsParams = {
    state: AccountsRootState & TransactionsRootState;
    context: StakingStepContext;
    queryClient: QueryClient;
};

// Read right before an adapter call, so the account and its transactions come from one state: a
// sync during an await may have moved both, as a mined nonce does. Null once the account is gone.
export const getStakingStepParams = ({
    state,
    context,
    queryClient,
}: GetStakingStepParamsParams): StakingStepParams | null => {
    const account = selectAccountByKey(state, context.session.accountKey);

    if (account === null) {
        return null;
    }

    const transactions = selectAccountTransactions(state, account.key);
    const productInfo = getCachedStakingProductInfo(queryClient, context.session.plan.productId);

    const {
        session: { plan },
        planStep: step,
    } = context;

    return { account, plan, step, transactions, productInfo };
};
