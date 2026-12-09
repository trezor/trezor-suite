import {
    type StakingPlatform,
    type StakingPosition,
    type StakingProductDescriptor,
    type StakingProvider,
} from '@suite-common/earn-staking-common';
import {
    mockStakingProductDescriptor,
    mockStakingProvider,
} from '@suite-common/earn-staking-common/mocks';
import type { AccountKey } from '@suite-common/wallet-types';

import type { StakingAccountTransactions } from '../src/state/stakingPositionsReducer';
import {
    type StakingState,
    stakingActions,
    stakingInitialState,
    stakingReducer,
} from '../src/state/stakingReducer';
import type { StakingSession } from '../src/state/stakingSessionsReducer';

type MockStakingStateParams = {
    platform?: StakingPlatform;
    descriptors?: readonly StakingProductDescriptor[];
    providers?: readonly StakingProvider[];
    positions?: Partial<Record<AccountKey, readonly StakingPosition[]>>;
    transactions?: Partial<Record<AccountKey, StakingAccountTransactions>>;
    sessions?: readonly StakingSession[];
};

export const mockStakingState = ({
    platform = 'desktop',
    descriptors = [mockStakingProductDescriptor()],
    providers = [mockStakingProvider()],
    positions = {},
    transactions = {},
    sessions = [],
}: MockStakingStateParams = {}): StakingState => {
    const withProducts = stakingReducer(
        stakingInitialState,
        stakingActions.productsRegistered({ platform, descriptors, providers }),
    );
    const accountKeys = [
        ...new Set([...Object.keys(positions), ...Object.keys(transactions)]),
    ] as AccountKey[];
    const withPositions = accountKeys.reduce(
        (state, accountKey) =>
            stakingReducer(
                state,
                stakingActions.positionsSynced({
                    accountKey,
                    positions: positions[accountKey] ?? [],
                    transactions: transactions[accountKey] ?? {},
                }),
            ),
        withProducts,
    );

    return sessions.reduce(
        (state, session) => stakingReducer(state, stakingActions.sessionStarted({ session })),
        withPositions,
    );
};
