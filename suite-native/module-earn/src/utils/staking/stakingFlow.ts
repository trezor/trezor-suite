import {
    type StakingRootState,
    selectStakeableStakingProductDescriptorBySymbol,
    selectStakingAccountPositionEntry,
} from '@suite-common/earn-staking';
import { type StakingOperation, type StakingProductId } from '@suite-common/earn-staking-common';
import { type AccountsRootState, selectAccountNetworkSymbol } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';

import { type EarnFormDraftPrefix } from '../../types';

export const STAKING_FLOW_OPERATIONS = {
    stake: 'stake',
    unstake: 'unstake',
    claim: 'withdraw',
} as const satisfies Record<EarnFormDraftPrefix, StakingOperation>;

export const selectStakingFlowProductId = (
    state: StakingRootState & AccountsRootState,
    accountKey: AccountKey,
    stakeType: EarnFormDraftPrefix,
): StakingProductId | null => {
    if (stakeType !== 'stake') {
        return selectStakingAccountPositionEntry(state, accountKey)?.position.productId ?? null;
    }

    const networkSymbol = selectAccountNetworkSymbol(state, accountKey);

    if (networkSymbol === null) {
        return null;
    }

    return selectStakeableStakingProductDescriptorBySymbol(state, networkSymbol)?.id ?? null;
};
