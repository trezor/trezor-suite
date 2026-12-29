import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { messages } from '@suite/intl';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type CardanoVoteDelegation,
    type StakingPosition,
    type StakingProductDescriptor,
    type StakingProductInfo,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { commonQueryKeys } from '@suite-common/react-query';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mockCardanoStakingAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailInfoCard } from './StakingPositionDetailInfoCard';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ADA,
    SOL,
    TRX,
    ZERO_BALANCES,
    adaProduct,
    amount,
    createEarnStakingTableState,
    mockAccount,
    mockStakedPosition,
    products,
    solProduct,
    trxProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const mockUseSolanaRewardsTotal = jest.fn();
const mockRefreshStakingProductInfo = jest.fn(() => ({ type: 'test/refreshStakingProductInfo' }));

jest.mock('@suite-common/earn-staking', () => ({
    ...jest.requireActual('@suite-common/earn-staking'),
    refreshStakingProductInfoThunk: () => mockRefreshStakingProductInfo(),
}));

// The card decides when it needs the lifetime figure; the real hook answers it unless a test
// sets the answer.
jest.mock('@suite-common/earn-staking-api', () => {
    const actual = jest.requireActual('@suite-common/earn-staking-api');

    return {
        ...actual,
        useSolanaRewardsTotal: (...args: Parameters<typeof actual.useSolanaRewardsTotal>) => {
            const result = actual.useSolanaRewardsTotal(...args);

            return mockUseSolanaRewardsTotal(...args) ?? result;
        },
    };
});

const NEXT_PAYOUT = messages.TR_EARN_STAKING_DETAIL_NEXT_REWARD_PAYOUT.defaultMessage;
const REWARD_CYCLE = messages.TR_EARN_STAKING_DETAIL_REWARD_CYCLE.defaultMessage;

const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA' });
const trxAccount = mockAccount({ symbol: TRX, descriptor: 'TRX' });

type RenderParams = {
    account: Account;
    descriptor: StakingProductDescriptor;
    position: StakingPosition;
    productInfo?: StakingProductInfo;
    lifetimeSolanaRewards?: string;
    /** Positions the account holds in other products than the rendered one. */
    otherPositions?: readonly StakingPosition[];
    queryClient?: ReturnType<typeof mockStakingQueryClient>;
};

const renderInfoCard = ({
    account,
    descriptor,
    position,
    productInfo,
    lifetimeSolanaRewards,
    otherPositions = [],
    queryClient = mockStakingQueryClient({
        productInfo: productInfo === undefined ? {} : { [descriptor.id]: productInfo },
    }),
}: RenderParams) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        descriptors: products.includes(descriptor) ? products : [...products, descriptor],
        positions: { [account.key]: [...otherPositions, position] },
    });
    const report = mock<DesktopAnalyticsDep['analytics']['report']>();
    const { services } = createTestCompositionRoot<
        { services: DesktopAnalyticsDep },
        MockSuiteState
    >({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({ analytics: mockDesktopAnalytics(report) }),
    });

    if (lifetimeSolanaRewards !== undefined) {
        queryClient.setQueryData(
            commonQueryKeys.solanaRewardsTotal(account.symbol, account.descriptor),
            lifetimeSolanaRewards,
        );
    }

    const view = renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            <StakingPositionDetailInfoCard />
        </StakingPositionDetailProvider>,
        { queryClient },
    );

    return { ...view, report };
};

const target = (value: string, address = 'target') => ({
    address,
    providerId: stakingProviderIdSchema.parse('everstake'),
    amount: amount(value),
});

const TOTAL_REWARDS = messages.TR_EARN_STAKING_DETAIL_TOTAL_REWARDS.defaultMessage;
const RESTAKED_BADGE = '@earn/staking-position/restaked-badge';
const solAccount = mockAccount({ symbol: SOL, descriptor: 'SOL' });
const noRateInfo = mockStakingProductInfo({
    rate: null,
    nextRewardAt: null,
    rewardPeriodDays: null,
    targets: [],
});

describe('StakingPositionDetailInfoCard', () => {
    describe('total rewards', () => {
        afterEach(() => {
            mockUseSolanaRewardsTotal.mockReset();
        });

        it('keeps the lifetime Solana total with a retry when its request fails', async () => {
            const refetch = jest.fn();
            mockUseSolanaRewardsTotal.mockReturnValue({
                data: undefined,
                isLoading: false,
                isError: true,
                refetch,
            });

            renderInfoCard({
                account: solAccount,
                descriptor: solProduct,
                position: mockStakedPosition(solProduct.id, '3000000000'),
                productInfo: noRateInfo,
            });

            expect(screen.getByText(TOTAL_REWARDS)).toBeInTheDocument();
            expect(
                screen.getByTestId('@earn/position/info-row/total-rewards/value'),
            ).toHaveTextContent(messages.TR_EARN_N_A.defaultMessage);

            await userEvent.click(screen.getByTestId('@earn/staking-position/total-rewards/retry'));

            expect(refetch).toHaveBeenCalledTimes(1);
        });

        it('leaves the Tron voting rewards to the claim card', () => {
            renderInfoCard({
                account: trxAccount,
                descriptor: trxProduct,
                position: mockStakedPosition(trxProduct.id, '100000000', {
                    balances: {
                        ...ZERO_BALANCES,
                        staked: amount('100000000'),
                        rewards: amount('3000000'),
                    },
                }),
                productInfo: noRateInfo,
            });

            expect(screen.queryByText(TOTAL_REWARDS)).not.toBeInTheDocument();
        });

        it('shows the lifetime Solana rewards instead of the epoch estimate on the position', () => {
            renderInfoCard({
                account: solAccount,
                descriptor: solProduct,
                position: mockStakedPosition(solProduct.id, '3000000000', {
                    balances: {
                        ...ZERO_BALANCES,
                        staked: amount('3000000000'),
                        rewards: amount('1000000'),
                    },
                }),
                productInfo: noRateInfo,
                lifetimeSolanaRewards: '2500000000',
            });

            expect(screen.getByText(/2\.50? SOL/)).toBeInTheDocument();
            expect(screen.queryByText(/0\.001/)).not.toBeInTheDocument();
            expect(screen.getByTestId(RESTAKED_BADGE)).toHaveTextContent(
                messages.TR_EARN_STAKING_RESTAKED_BADGE.defaultMessage,
            );
        });

        it('asks for the lifetime Solana figure only for a position the account counts', () => {
            const solExternalProduct = mockStakingProductDescriptor({
                networkSymbol: SOL,
                providerId: stakingProviderIdSchema.parse('external'),
                type: 'native',
                rewardsKind: 'expected',
                operations: [],
                isCountedInAccountTotals: false,
            });

            renderInfoCard({
                account: solAccount,
                descriptor: solProduct,
                position: mockStakedPosition(solProduct.id, '3000000000'),
                productInfo: noRateInfo,
            });

            expect(mockUseSolanaRewardsTotal).toHaveBeenLastCalledWith(solAccount, {
                enabled: true,
            });

            renderInfoCard({
                account: solAccount,
                descriptor: solExternalProduct,
                position: mockStakedPosition(solExternalProduct.id, '3000000000'),
                productInfo: noRateInfo,
            });

            // The external product shows no total, so the address is not sent for it.
            expect(mockUseSolanaRewardsTotal).toHaveBeenLastCalledWith(solAccount, {
                enabled: false,
            });
        });

        it('leaves the Cardano rewards to the claim card', () => {
            renderInfoCard({
                account: adaAccount,
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000'),
                productInfo: noRateInfo,
            });

            expect(screen.queryByText(TOTAL_REWARDS)).not.toBeInTheDocument();
            expect(screen.queryByTestId(RESTAKED_BADGE)).not.toBeInTheDocument();
        });
    });

    describe('rate', () => {
        const NOT_EARNING_RATE = '@earn/staking-position/rate-not-earning';
        const RATE_ROW = '@earn/position/info-row/apy';
        const RATE_VALUE = `${RATE_ROW}/value`;
        const YEARLY_REWARDS_VALUE = '@earn/position/info-row/estimated-yearly-rewards/value';
        const RETRY = '@earn/staking-position/rate/retry';
        const RATE_N_A = messages.TR_EARN_RATE_N_A.defaultMessage;
        const N_A = messages.TR_EARN_N_A.defaultMessage;
        const SKELETON = '[data-component="Skeleton"]';
        const solPosition = mockStakedPosition(solProduct.id, '3000000000');

        it('waits for the product info with skeletons rather than a missing rate', () => {
            renderInfoCard({ account: solAccount, descriptor: solProduct, position: solPosition });

            expect(screen.getByTestId(RATE_VALUE)).not.toHaveTextContent(RATE_N_A);
            expect(screen.getByTestId(RATE_VALUE).querySelector(SKELETON)).toBeInTheDocument();
            expect(screen.getByTestId(YEARLY_REWARDS_VALUE)).not.toHaveTextContent(N_A);
            expect(
                screen.getByTestId(YEARLY_REWARDS_VALUE).querySelector(SKELETON),
            ).toBeInTheDocument();
            expect(screen.queryByTestId(RETRY)).not.toBeInTheDocument();
        });

        it('reads N/A and offers to try again once the product info failed to load', async () => {
            mockRefreshStakingProductInfo.mockClear();
            const queryClient = mockStakingQueryClient();
            await queryClient.prefetchQuery({
                queryKey: commonQueryKeys.stakingProductInfo(solProduct.id),
                queryFn: () => Promise.reject(new Error('offline')),
                retry: false,
            });

            renderInfoCard({
                account: solAccount,
                descriptor: solProduct,
                position: solPosition,
                queryClient,
            });

            expect(screen.getByTestId(RATE_VALUE)).toHaveTextContent(RATE_N_A);
            expect(screen.getByTestId(YEARLY_REWARDS_VALUE)).toHaveTextContent(N_A);

            await userEvent.click(screen.getByTestId(RETRY));

            expect(mockRefreshStakingProductInfo).toHaveBeenCalledTimes(1);
        });

        it('reads N/A without a retry for a product that quotes no rate', () => {
            renderInfoCard({
                account: solAccount,
                descriptor: solProduct,
                position: solPosition,
                productInfo: noRateInfo,
            });

            expect(screen.getByTestId(RATE_VALUE)).toHaveTextContent(RATE_N_A);
            expect(screen.queryByTestId(RETRY)).not.toBeInTheDocument();
        });

        it('names the row Rate and puts the kind of the rate beside its value', () => {
            renderInfoCard({
                account: solAccount,
                descriptor: solProduct,
                position: mockStakedPosition(solProduct.id, '3000000000'),
                productInfo: mockStakingProductInfo({ rate: 4 }),
            });

            const row = screen.getByTestId(RATE_ROW);
            expect(row).toHaveTextContent(messages.TR_EARN_RATE.defaultMessage);
            // One message names the approximate figure with its kind.
            expect(screen.getByTestId('@earn/staking-position/rate')).toHaveTextContent(
                /^~4\s?% APY$/,
            );
        });

        const adaExternalProduct = mockStakingProductDescriptor({
            networkSymbol: ADA,
            providerId: stakingProviderIdSchema.parse('external'),
            type: 'native',
            operations: ['unstake', 'claim', 'vote'],
            options: [],
            consentKey: null,
            messageSystemFeatures: {},
        });

        const externalPosition = (overrides: Partial<StakingPosition> = {}) =>
            mockStakedPosition(adaExternalProduct.id, '100000000', {
                lockup: 'liquid',
                targets: [target('100000000', 'pool-outside')],
                operations: ['unstake', 'vote'],
                ...overrides,
            });

        it('shows a zero rate and zero yearly rewards for a retired provider', () => {
            renderInfoCard({
                account: adaAccount,
                descriptor: adaExternalProduct,
                position: externalPosition({
                    warnings: [
                        { code: 'outdated-provider', providerId: adaExternalProduct.providerId },
                    ],
                }),
                productInfo: mockStakingProductInfo({ rate: 3, nextRewardAt: null, targets: [] }),
            });

            expect(screen.getByTestId(NOT_EARNING_RATE)).toHaveTextContent(/^0\s?% APY$/);
            // The yearly rewards read the zero rate, not the product's 3 %; the reward balance is
            // left to the claim card.
            expect(screen.getAllByText(/^0 ADA$/)).toHaveLength(1);
            expect(screen.queryByText(/^3 ADA$/)).not.toBeInTheDocument();
        });
    });

    describe('rate of Tron representatives', () => {
        const YEARLY_REWARDS = '@earn/staking-position/yearly-rewards';
        const FIFTY_TRX = '50000000';

        const representative = (address: string, rate: number) => ({
            address,
            providerId: stakingProviderIdSchema.parse('everstake'),
            rate,
            saturation: null,
        });
        const splitVotes = mockStakedPosition(trxProduct.id, '100000000', {
            targets: [target(FIFTY_TRX, 'sr1'), target(FIFTY_TRX, 'sr-outside')],
        });

        it('estimates the yearly rewards of each representative at its own rate', () => {
            renderInfoCard({
                account: trxAccount,
                descriptor: trxProduct,
                position: splitVotes,
                productInfo: mockStakingProductInfo({
                    rate: null,
                    nextRewardAt: null,
                    targets: [representative('sr1', 4), representative('sr-outside', 2)],
                }),
            });

            expect(screen.getByTestId(YEARLY_REWARDS)).toHaveTextContent(/3(\.00)? TRX/);
        });

        it('leaves the votes for a representative without a rate out', () => {
            renderInfoCard({
                account: trxAccount,
                descriptor: trxProduct,
                position: splitVotes,
                productInfo: mockStakingProductInfo({
                    rate: null,
                    nextRewardAt: null,
                    targets: [representative('sr1', 4)],
                }),
            });

            expect(screen.getByTestId(YEARLY_REWARDS)).toHaveTextContent(/2(\.00)? TRX/);
        });
    });

    describe('next reward payout and reward cycle', () => {
        it('shows neither row until the product info is cached', () => {
            renderInfoCard({
                account: adaAccount,
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000'),
            });

            expect(screen.queryByText(NEXT_PAYOUT)).not.toBeInTheDocument();
            expect(screen.queryByText(REWARD_CYCLE)).not.toBeInTheDocument();
        });
    });

    describe('representatives', () => {
        const REPRESENTATIVES = messages.TR_EARN_STAKING_TRX_REPRESENTATIVES.defaultMessage;
        const HUNDRED_TRX = '100000000';

        const tronDetails: StakingPosition['details'] = {
            kind: 'tron-staking',
            frozen: { energy: amount(HUNDRED_TRX), bandwidth: amount('0') },
            delegated: { energy: amount('0'), bandwidth: amount('0') },
            votingPower: amount(HUNDRED_TRX),
            unallocatedVotingPower: amount('0'),
            rewardClaimAvailableAt: null,
        };
        const votedPosition = mockStakedPosition(trxProduct.id, HUNDRED_TRX, {
            targets: [{ ...target(HUNDRED_TRX), name: 'Luganodes' }],
            details: tronDetails,
        });

        it('reads the votes of its own position, not of another product the account holds', () => {
            const otherTrxProduct = mockStakingProductDescriptor({
                networkSymbol: TRX,
                providerId: stakingProviderIdSchema.parse('external'),
                type: 'native',
                operations: [],
                consentKey: null,
                isCountedInAccountTotals: false,
            });

            renderInfoCard({
                account: trxAccount,
                descriptor: otherTrxProduct,
                position: mockStakedPosition(otherTrxProduct.id, HUNDRED_TRX, {
                    targets: [target(HUNDRED_TRX)],
                }),
                otherPositions: [votedPosition],
                productInfo: noRateInfo,
            });

            expect(screen.queryByText(REPRESENTATIVES)).not.toBeInTheDocument();
        });
    });

    describe('voting delegation', () => {
        const VOTING_DELEGATION = messages.TR_EARN_STAKING_ADA_VOTING_DELEGATION.defaultMessage;

        // The account's own data says nothing of the DRep, so the row can only read the position.
        const everstakeAccount = mockCardanoStakingAccount('everstakeMissingDrep');

        const EVERSTAKE_DREP_ID = 'drep1yt8p080ajks6zdnxd9z6a6q60p9sm9j5rl7tc63mfna8r6cnp4wr3';
        const everstakeVoteDelegation: CardanoVoteDelegation = {
            kind: 'provider',
            providerId: stakingProviderIdSchema.parse('everstake'),
            drepId: EVERSTAKE_DREP_ID,
        };

        // The product classifies the delegation, so the row reads it and no DRep id.
        const delegatedPosition = (
            voteDelegation: CardanoVoteDelegation | null,
            overrides: Partial<StakingPosition> = {},
        ) =>
            mockStakedPosition(adaProduct.id, '100000000', {
                lockup: 'liquid',
                operations: ['unstake', 'claim', 'vote'],
                details: {
                    kind: 'cardano-delegation',
                    poolId: 'pool1everstake',
                    drep:
                        voteDelegation === null
                            ? null
                            : { id: voteDelegation.drepId, hasScript: false },
                    voteDelegation,
                },
                ...overrides,
            });

        it.each([
            [
                'Abstain',
                { kind: 'abstain', drepId: 'drep_always_abstain' },
                'TR_EARN_STAKING_ADA_VOTE_ABSTAIN',
            ],
            [
                'No confidence',
                { kind: 'no-confidence', drepId: 'drep_always_no_confidence' },
                'TR_EARN_STAKING_ADA_VOTE_NO_CONFIDENCE',
            ],
            ['None', null, 'TR_EARN_STAKING_ADA_NONE'],
            [
                'Custom DRep',
                { kind: 'custom', drepId: 'drep1customdrep' },
                'TR_EARN_STAKING_ADA_CUSTOM_DREP',
            ],
            [
                'a provider the platform does not register',
                {
                    kind: 'provider',
                    providerId: stakingProviderIdSchema.parse('unknown'),
                    drepId: 'drep1unknownprovider',
                },
                'TR_EARN_STAKING_ADA_CUSTOM_DREP',
            ],
        ] as const)('names the current delegation %s', (_, voteDelegation, translationId) => {
            renderInfoCard({
                account: everstakeAccount,
                descriptor: adaProduct,
                position: delegatedPosition(voteDelegation),
                productInfo: noRateInfo,
            });

            expect(screen.getByText(VOTING_DELEGATION)).toBeInTheDocument();
            expect(screen.getByText(messages[translationId].defaultMessage)).toBeInTheDocument();
        });

        it('names the provider of its DRep', () => {
            const withoutDrep = renderInfoCard({
                account: everstakeAccount,
                descriptor: adaProduct,
                position: delegatedPosition(null),
                productInfo: noRateInfo,
            });
            // The provider row names Everstake too, so the DRep adds one more.
            const providerMentions = screen.queryAllByText('Everstake').length;
            withoutDrep.unmount();

            renderInfoCard({
                account: everstakeAccount,
                descriptor: adaProduct,
                position: delegatedPosition(everstakeVoteDelegation),
                productInfo: noRateInfo,
            });

            expect(screen.getByText(VOTING_DELEGATION)).toBeInTheDocument();
            expect(screen.getAllByText('Everstake')).toHaveLength(providerMentions + 1);
        });

        it('opens the change-delegate flow from the row', async () => {
            const { report } = renderInfoCard({
                account: everstakeAccount,
                descriptor: adaProduct,
                position: delegatedPosition(everstakeVoteDelegation),
                productInfo: noRateInfo,
            });

            await userEvent.click(screen.getByText(VOTING_DELEGATION));

            expect(report).toHaveBeenCalledWith({
                type: events.stakingChangeDelegateEvent.name,
                payload: { action: 'continue', step: 'staking-position', networkSymbol: 'ada' },
            });
        });
    });
});
