import '@suite-common/test-utils/globalOverrides';

import { type ReactElement } from 'react';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { messages } from '@suite/intl';
import {
    type SolanaRewardsHistory as SolanaRewardsHistoryResult,
    type SolanaRewardsTotalQueryResult,
} from '@suite-common/earn-staking-api';
import {
    type StakingPosition,
    type StakingPositionTransaction,
} from '@suite-common/earn-staking-common';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import {
    SOL,
    createEarnStakingTableState,
    mockAccount,
    mockStakedPosition,
    solProduct,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailHistory } from '../StakingPositionDetailHistory';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

type RewardsData = NonNullable<SolanaRewardsHistoryResult['data']>;

const mockUseSolanaRewardsHistory = jest.fn<
    Partial<SolanaRewardsHistoryResult>,
    [Account, { enabled?: boolean }]
>();
const mockFetchAllTransactions = jest.fn<{ type: string }, [unknown]>(() => ({
    type: 'test/fetchAllTransactions',
}));

type TransactionListProps = { customActions?: ReactElement };

// The list itself is the transaction list's business; the section only switches to it.
jest.mock('#src/views/wallet/transactions/TransactionList/TransactionList', () => ({
    TransactionList: ({ customActions }: TransactionListProps) => (
        <div data-testid="@wallet/accounts/transaction-list">{customActions}</div>
    ),
}));
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAllTransactionsForAccountThunk: (params: unknown) => mockFetchAllTransactions(params),
}));
jest.mock('@suite-common/earn-staking-api', () => ({
    ...jest.requireActual('@suite-common/earn-staking-api'),
    useSolanaRewardsHistory: (account: Account, options: { enabled?: boolean }) =>
        mockUseSolanaRewardsHistory(account, options),
    useSolanaRewardsTotal: (): Partial<SolanaRewardsTotalQueryResult> => ({
        data: '0',
        isLoading: false,
    }),
}));

const TABS = '@earn/staking-position/solana-history/tab';
const REWARD_ITEM = '@staking/rewards-item';
const TRANSACTION_LIST = '@wallet/accounts/transaction-list';
const NO_REWARDS = messages.TR_EARN_REWARDS_ARE_EMPTY.defaultMessage;

const solAccount = mockAccount({ symbol: SOL, descriptor: 'SOL' });
const dsolAccount = mockAccount({ symbol: asNetworkSymbol('dsol'), descriptor: 'DSOL' });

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

const stakeStakingTransaction: StakingPositionTransaction = {
    txid: 'stake-txid',
    operation: 'stake',
};
const stakeTransaction = testMocks.getWalletTransaction({
    descriptor: solAccount.descriptor,
    deviceState: solAccount.deviceState,
    symbol: solAccount.symbol,
    txid: 'stake-txid',
    blockHeight: 100,
});

type RenderParams = {
    account?: Account;
    position?: StakingPosition | null;
    rewardCount?: number;
    hasTransactions?: boolean;
    hasRewardsFailed?: boolean;
};

const renderHistory = ({
    account = solAccount,
    position = null,
    rewardCount = 0,
    hasTransactions = false,
    hasRewardsFailed = false,
}: RenderParams = {}) => {
    mockUseSolanaRewardsHistory.mockReturnValue(
        hasRewardsFailed
            ? { data: undefined, isSuccess: false, isLoading: false, isError: true }
            : { data: rewards(rewardCount), isSuccess: true, isLoading: false, isError: false },
    );

    const state = createEarnStakingTableState({
        accounts: [account],
        positions: { [account.key]: position === null ? [] : [position] },
    });
    const initialState: MockSuiteState = hasTransactions
        ? {
              ...state,
              earn: {
                  staking: {
                      ...state.earn.staking,
                      transactions: {
                          [account.key]: {
                              [solProduct.id]: [stakeStakingTransaction],
                          },
                      },
                  },
              },
              wallet: {
                  ...state.wallet,
                  transactions: {
                      ...state.wallet.transactions,
                      transactions: { [account.key]: [stakeTransaction] },
                  },
              },
          }
        : state;
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });

    return renderWithProviders(
        { ...services, networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={account} descriptor={solProduct}>
            <StakingPositionDetailHistory />
        </StakingPositionDetailProvider>,
    );
};

describe('SolanaStakingHistory', () => {
    beforeEach(() => {
        mockUseSolanaRewardsHistory.mockReset();
        mockFetchAllTransactions.mockClear();
    });

    it('shows nothing to an account that never staked', () => {
        renderHistory();

        expect(screen.queryByText(NO_REWARDS)).not.toBeInTheDocument();
        expect(screen.queryByTestId(TRANSACTION_LIST)).not.toBeInTheDocument();
    });

    describe('rewards request', () => {
        // An account whose loaded transactions reach the total its backend reports.
        const withCompleteHistory = (total: number): Account => ({
            ...solAccount,
            history: { ...solAccount.history, total },
        });
        const isRewardsRequested = () =>
            mockUseSolanaRewardsHistory.mock.calls.every(
                ([, options]) => options.enabled !== false,
            );

        it('keeps the address of an account known never to have staked from the rewards API', () => {
            renderHistory({ account: withCompleteHistory(0) });

            expect(isRewardsRequested()).toBe(false);
            expect(screen.queryByTestId(TRANSACTION_LIST)).not.toBeInTheDocument();
        });

        it('asks for the rewards of an account without a position while its history loads', () => {
            renderHistory();

            expect(isRewardsRequested()).toBe(true);
        });

        it('asks for the rewards of an account that left, as its history shows', () => {
            renderHistory({
                account: withCompleteHistory(1),
                rewardCount: 1,
                hasTransactions: true,
            });

            expect(isRewardsRequested()).toBe(true);
            expect(screen.getAllByTestId(REWARD_ITEM)).toHaveLength(1);
        });
    });

    it('tells an account with stake and no rewards yet to wait, without a switch', () => {
        renderHistory({ position: mockStakedPosition(solProduct.id, '3000000000') });

        expect(screen.getByText(NO_REWARDS)).toBeInTheDocument();
        expect(screen.queryByTestId(`${TABS}/transactions`)).not.toBeInTheDocument();
    });

    it('fetches the whole account history while it shows the rewards, so older staking transactions get their tab', () => {
        renderHistory({
            position: mockStakedPosition(solProduct.id, '3000000000'),
            rewardCount: 2,
        });

        expect(screen.getAllByTestId(REWARD_ITEM)).toHaveLength(2);
        expect(screen.queryByTestId(TRANSACTION_LIST)).not.toBeInTheDocument();
        expect(mockFetchAllTransactions).toHaveBeenCalledWith({
            accountKey: solAccount.key,
            noLoading: true,
        });
    });

    it('switches between the rewards and the transactions of a staking account', async () => {
        renderHistory({
            position: mockStakedPosition(solProduct.id, '3000000000'),
            rewardCount: 2,
            hasTransactions: true,
        });

        expect(screen.getAllByTestId(REWARD_ITEM)).toHaveLength(2);

        await userEvent.click(screen.getByTestId(`${TABS}/transactions`));

        expect(screen.getByTestId(TRANSACTION_LIST)).toBeInTheDocument();
        expect(screen.queryByTestId(REWARD_ITEM)).not.toBeInTheDocument();
    });

    it('keeps the rewards of an account that left, beside its transactions', () => {
        renderHistory({ rewardCount: 1, hasTransactions: true });

        expect(screen.getAllByTestId(REWARD_ITEM)).toHaveLength(1);
        expect(screen.getByTestId(`${TABS}/transactions`)).toBeInTheDocument();
    });

    it('lists only the transactions of a testnet account, whose rewards Suite does not read', () => {
        renderHistory({
            account: dsolAccount,
            position: mockStakedPosition(solProduct.id, '3000000000'),
            hasTransactions: true,
        });

        expect(screen.getByTestId(TRANSACTION_LIST)).toBeInTheDocument();
        expect(screen.queryByText(NO_REWARDS)).not.toBeInTheDocument();
        expect(screen.queryByTestId(`${TABS}/rewards`)).not.toBeInTheDocument();
    });

    it('shows nothing to a testnet account with stake and no transactions', () => {
        renderHistory({
            account: dsolAccount,
            position: mockStakedPosition(solProduct.id, '3000000000'),
        });

        expect(screen.queryByText(NO_REWARDS)).not.toBeInTheDocument();
        expect(screen.queryByTestId(TRANSACTION_LIST)).not.toBeInTheDocument();
    });

    it('keeps the rewards of an account that left with their error when the request fails', () => {
        renderHistory({ hasTransactions: true, hasRewardsFailed: true });

        expect(screen.getByTestId(`${TABS}/rewards`)).toBeInTheDocument();
        expect(screen.getByTestId('@staking/rewards-error/retry')).toBeInTheDocument();
    });

    it('tells no failure to an account that never staked', () => {
        renderHistory({ hasRewardsFailed: true });

        expect(screen.queryByTestId('@staking/rewards-error')).not.toBeInTheDocument();
        expect(screen.queryByTestId(TRANSACTION_LIST)).not.toBeInTheDocument();
    });

    it('lists only the transactions of an account that left without rewards', () => {
        renderHistory({ hasTransactions: true });

        expect(screen.getByTestId(TRANSACTION_LIST)).toBeInTheDocument();
        expect(screen.queryByText(NO_REWARDS)).not.toBeInTheDocument();
        expect(screen.queryByTestId(`${TABS}/rewards`)).not.toBeInTheDocument();
    });
});
