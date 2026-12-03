import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingProductDescriptor,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { commonQueryKeys } from '@suite-common/react-query';
import { createTestCompositionRoot } from '@suite-common/test-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { SOLANA_REWARDS_PAGE_SIZE } from './SolanaRewardsHistory';
import { SolanaRewardsWarning } from './SolanaRewardsWarning';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import {
    SOL,
    createEarnStakingTableState,
    mockAccount,
    mockStakedPosition,
    products,
    solProduct,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

const WARNING = '@wallet/staking/rewards-warning';

const solAccount = mockAccount({ symbol: SOL, descriptor: 'SOL' });

const solExternalProduct = mockStakingProductDescriptor({
    networkSymbol: SOL,
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    rewardsKind: 'expected',
    operations: [],
    isCountedInAccountTotals: false,
});

type RenderParams = {
    descriptor?: StakingProductDescriptor;
    position?: StakingPosition | null;
    notAvailableYet?: boolean;
};

const renderWarning = ({
    descriptor = solProduct,
    position = mockStakedPosition(descriptor.id, '3000000000'),
    notAvailableYet = true,
}: RenderParams = {}) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [solAccount],
        descriptors: [...products, solExternalProduct],
        positions: { [solAccount.key]: position === null ? [] : [position] },
    });
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });

    // The first page of the rewards history, which the history and the warning share.
    const queryClient = mockStakingQueryClient();
    queryClient.setQueryData(
        commonQueryKeys.solanaRewards(
            solAccount.symbol,
            solAccount.descriptor,
            0,
            SOLANA_REWARDS_PAGE_SIZE,
        ),
        { rewards: [], totalCount: 0, notAvailableYet, outOfSync: false },
    );

    return renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={solAccount} descriptor={descriptor}>
            <SolanaRewardsWarning />
        </StakingPositionDetailProvider>,
        { queryClient },
    );
};

describe('SolanaRewardsWarning', () => {
    it('warns that the staking API has no rewards of the position yet', () => {
        renderWarning();

        expect(screen.getByTestId(WARNING)).toBeInTheDocument();
    });

    it('renders nothing once the staking API has the rewards', () => {
        renderWarning({ notAvailableYet: false });

        expect(screen.queryByTestId(WARNING)).not.toBeInTheDocument();
    });

    it('renders nothing without a position', () => {
        renderWarning({ position: null });

        expect(screen.queryByTestId(WARNING)).not.toBeInTheDocument();
    });

    it('renders nothing on the stake with validators Suite does not offer', () => {
        renderWarning({ descriptor: solExternalProduct });

        expect(screen.queryByTestId(WARNING)).not.toBeInTheDocument();
    });
});
