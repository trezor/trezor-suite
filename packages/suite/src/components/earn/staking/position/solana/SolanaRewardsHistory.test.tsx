import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { messages } from '@suite/intl';
import { type SolanaRewardsHistory as SolanaRewardsHistoryResult } from '@suite-common/earn-staking-api';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { SolanaRewardsHistory } from './SolanaRewardsHistory';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import {
    SOL,
    createEarnStakingTableState,
    mockAccount,
    solProduct,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

type RewardsData = NonNullable<SolanaRewardsHistoryResult['data']>;

const mockUseSolanaRewardsHistory = jest.fn<Partial<SolanaRewardsHistoryResult>, [Account]>();

jest.mock('@suite-common/earn-staking-api', () => ({
    ...jest.requireActual('@suite-common/earn-staking-api'),
    useSolanaRewardsHistory: (account: Account) => mockUseSolanaRewardsHistory(account),
}));

const DSOL = asNetworkSymbol('dsol');

const dsolAccount = mockAccount({ symbol: DSOL, descriptor: 'DSOL' });
const solAccount = mockAccount({ symbol: SOL, descriptor: 'SOL' });

const rewards = (count: number): RewardsData => ({
    rewards: Array.from({ length: count }, (_, index) => ({
        epoch: 700 - index,
        delegator: 'StakeAccount1111111111111111111111111111111',
        amount: '1000000',
        currency: 'SOL',
        time: `2026-11-0${(index % 9) + 1}T00:00:00.000Z`,
    })),
    totalCount: count,
    notAvailableYet: false,
    outOfSync: false,
});

const renderHistory = (account: Account) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
    });
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });

    return renderWithProviders(
        { ...services, networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={account} descriptor={solProduct}>
            <SolanaRewardsHistory />
        </StakingPositionDetailProvider>,
    );
};

describe('SolanaRewardsHistory', () => {
    beforeEach(() => {
        mockUseSolanaRewardsHistory.mockReset();
    });

    it('offers a retry when the first request fails', async () => {
        const refetch = jest.fn();
        mockUseSolanaRewardsHistory.mockReturnValue({
            data: undefined,
            isSuccess: false,
            isLoading: false,
            isError: true,
            refetch,
        });

        renderHistory(solAccount);

        expect(screen.queryByTestId('@staking/rewards-item')).not.toBeInTheDocument();
        await userEvent.click(screen.getByTestId('@staking/rewards-error/retry'));

        expect(refetch).toHaveBeenCalledTimes(1);
    });

    it('keeps the rewards it has when a refetch fails', () => {
        mockUseSolanaRewardsHistory.mockReturnValue({
            data: rewards(2),
            isSuccess: false,
            isLoading: false,
            isError: true,
        });

        renderHistory(solAccount);

        expect(screen.getAllByTestId('@staking/rewards-item')).toHaveLength(2);
        expect(screen.queryByTestId('@staking/rewards-error')).not.toBeInTheDocument();
    });

    it('shows no history on a testnet', () => {
        mockUseSolanaRewardsHistory.mockReturnValue({
            data: rewards(2),
            isSuccess: true,
            isLoading: false,
            isError: false,
        });

        renderHistory(dsolAccount);

        expect(screen.queryByTestId('@staking/rewards-item')).not.toBeInTheDocument();
        expect(
            screen.getByText(messages.TR_EARN_REWARDS_ARE_EMPTY.defaultMessage),
        ).toBeInTheDocument();
    });
});
