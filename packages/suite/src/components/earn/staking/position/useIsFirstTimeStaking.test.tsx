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
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { useIsFirstTimeStaking } from './useIsFirstTimeStaking';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ETH,
    SOL,
    ZERO_BALANCES,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    products,
    solProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const PROBE = 'first-time-staking';

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });
const solAccount = mockAccount({ symbol: SOL, descriptor: 'SOL' });

const solExternalProduct = mockStakingProductDescriptor({
    networkSymbol: SOL,
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    rewardsKind: 'expected',
    operations: [],
    options: [],
    consentKey: null,
    isCountedInAccountTotals: false,
});

// A pool entry the account emptied: nothing staked, nothing to wait on, only a new stake to offer.
const emptiedEthPosition = (overrides: Partial<StakingPosition> = {}) =>
    mockStakedPosition(ethProduct.id, '0', {
        status: 'inactive',
        operations: ['stake'],
        ...overrides,
    });

const Probe = () => <span data-testid={PROBE}>{String(useIsFirstTimeStaking())}</span>;

type RenderParams = {
    account?: Account;
    descriptor?: StakingProductDescriptor;
    positions: readonly StakingPosition[];
};

const renderProbe = ({
    account = ethAccount,
    descriptor = ethProduct,
    positions,
}: RenderParams) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        descriptors: [...products, solExternalProduct],
        positions: { [account.key]: positions },
    });
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });

    renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            <Probe />
        </StakingPositionDetailProvider>,
        { queryClient: mockStakingQueryClient() },
    );

    return screen.getByTestId(PROBE).textContent === 'true';
};

describe('useIsFirstTimeStaking', () => {
    it.each([
        ['an account without a position in the product', []],
        ['a position that holds nothing and waits on nothing', [emptiedEthPosition()]],
    ])('welcomes %s', (_, positions) => {
        expect(renderProbe({ positions })).toBe(true);
    });

    it.each([
        ['a position that stakes', [mockStakedPosition(ethProduct.id, '1000000000000000000')]],
        [
            'a first stake that still confirms',
            [
                emptiedEthPosition({
                    status: 'activating',
                    operations: [],
                    pendingTransactions: [{ txid: 'stake-txid', operation: 'stake' }],
                }),
            ],
        ],
        [
            'an emptied position that waits on a transaction',
            [
                emptiedEthPosition({
                    pendingTransactions: [{ txid: 'withdraw-txid', operation: 'withdraw' }],
                }),
            ],
        ],
        [
            'a position that holds only rewards',
            [emptiedEthPosition({ balances: { ...ZERO_BALANCES, rewards: amount('1') } })],
        ],
    ])('shows %s', (_, positions) => {
        expect(renderProbe({ positions })).toBe(false);
    });

    it('shows the position to an account that stakes only outside of Suite', () => {
        expect(
            renderProbe({
                account: solAccount,
                descriptor: solProduct,
                positions: [
                    mockStakedPosition(solExternalProduct.id, '8000000000', { operations: [] }),
                ],
            }),
        ).toBe(false);
    });
});
