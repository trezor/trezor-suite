import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { messages } from '@suite/intl';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type CardanoVote,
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
    ETH,
    SOL,
    TRX,
    ZERO_BALANCES,
    adaProduct,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    products,
    solProduct,
    trxProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const DAY_MS = 24 * 60 * 60 * 1000;

const ONE_ETH = '1000000000000000000';

const NEXT_PAYOUT = messages.TR_EARN_STAKING_DETAIL_NEXT_REWARD_PAYOUT.defaultMessage;
const REWARD_CYCLE = messages.TR_EARN_STAKING_DETAIL_REWARD_CYCLE.defaultMessage;

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });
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
};

const renderInfoCard = ({
    account,
    descriptor,
    position,
    productInfo,
    lifetimeSolanaRewards,
    otherPositions = [],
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

    const queryClient = mockStakingQueryClient({
        productInfo: productInfo === undefined ? {} : { [descriptor.id]: productInfo },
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

const ESTIMATED_YEARLY_REWARDS =
    messages.TR_EARN_STAKING_DETAIL_ESTIMATED_YEARLY_REWARDS.defaultMessage;

const TOTAL_REWARDS = messages.TR_EARN_STAKING_DETAIL_TOTAL_REWARDS.defaultMessage;
const solAccount = mockAccount({ symbol: SOL, descriptor: 'SOL' });
const solExternalProduct = mockStakingProductDescriptor({
    networkSymbol: SOL,
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    rewardsKind: 'expected',
    operations: [],
    isCountedInAccountTotals: false,
});
const noRateInfo = mockStakingProductInfo({
    rate: null,
    nextRewardAt: null,
    rewardPeriodDays: null,
    targets: [],
});

describe('StakingPositionDetailInfoCard', () => {
    describe('tooltips', () => {
        const stakedEth = mockStakedPosition(ethProduct.id, ONE_ETH, {
            balances: {
                ...ZERO_BALANCES,
                staked: amount(ONE_ETH),
                rewards: amount('250000000000000000'),
            },
        });

        it('explains the APY on its label', async () => {
            renderInfoCard({
                account: ethAccount,
                descriptor: ethProduct,
                position: stakedEth,
                productInfo: noRateInfo,
            });

            await userEvent.hover(
                screen.getByText(messages.TR_EARN_STAKING_DETAIL_APY.defaultMessage),
            );

            expect(
                await screen.findByText(messages.TR_EARN_STAKING_DETAIL_APY_TOOLTIP.defaultMessage),
            ).toBeInTheDocument();
        });

        it('explains the APR on its label', async () => {
            renderInfoCard({
                account: trxAccount,
                descriptor: trxProduct,
                position: mockStakedPosition(trxProduct.id, '100000000'),
                productInfo: noRateInfo,
            });

            await userEvent.hover(
                screen.getByText(messages.TR_EARN_STAKING_DETAIL_APR.defaultMessage),
            );

            expect(
                await screen.findByText(messages.TR_EARN_STAKING_DETAIL_APR_TOOLTIP.defaultMessage),
            ).toBeInTheDocument();
        });

        it('explains the restaked total rewards on their label', async () => {
            renderInfoCard({
                account: ethAccount,
                descriptor: ethProduct,
                position: stakedEth,
                productInfo: noRateInfo,
            });

            await userEvent.hover(screen.getByText(TOTAL_REWARDS));

            expect(
                await screen.findByText(
                    messages.TR_EARN_STAKING_DETAIL_TOTAL_REWARDS_TOOLTIP.defaultMessage,
                ),
            ).toBeInTheDocument();
        });

        it('explains a pooled product on its name, with the coin', async () => {
            renderInfoCard({
                account: ethAccount,
                descriptor: ethProduct,
                position: stakedEth,
                productInfo: noRateInfo,
            });

            await userEvent.hover(screen.getByText(ethProduct.name));

            expect(
                await screen.findByText(/Your ETH is deposited into a staking pool/),
            ).toBeInTheDocument();
        });

        it('explains a native product on its name', async () => {
            renderInfoCard({
                account: adaAccount,
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000', { lockup: 'liquid' }),
                productInfo: noRateInfo,
            });

            await userEvent.hover(screen.getByText(adaProduct.name));

            expect(
                await screen.findByText(
                    messages.TR_EARN_STAKING_DETAIL_PRODUCT_NATIVE_TOOLTIP.defaultMessage,
                ),
            ).toBeInTheDocument();
        });
    });

    describe('total rewards', () => {
        it('shows the restaked rewards of a compounded position with their fiat value', () => {
            renderInfoCard({
                account: ethAccount,
                descriptor: ethProduct,
                position: mockStakedPosition(ethProduct.id, ONE_ETH, {
                    balances: {
                        ...ZERO_BALANCES,
                        staked: amount(ONE_ETH),
                        rewards: amount('250000000000000000'),
                    },
                }),
                productInfo: noRateInfo,
            });

            expect(screen.getByText(TOTAL_REWARDS)).toBeInTheDocument();
            expect(screen.getByText(/0\.25 ETH/)).toBeInTheDocument();
            expect(screen.getByText(/750/)).toBeInTheDocument();
        });

        it('shows the reward balance of a Cardano delegation', () => {
            renderInfoCard({
                account: adaAccount,
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000', {
                    balances: {
                        ...ZERO_BALANCES,
                        staked: amount('100000000'),
                        rewards: amount('500000'),
                    },
                }),
                productInfo: noRateInfo,
            });

            expect(screen.getByText(/0\.5 ADA/)).toBeInTheDocument();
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
        });

        it('leaves the account-wide Solana total off an external position', () => {
            renderInfoCard({
                account: solAccount,
                descriptor: solExternalProduct,
                position: mockStakedPosition(solExternalProduct.id, '3000000000', {
                    balances: {
                        ...ZERO_BALANCES,
                        staked: amount('3000000000'),
                        rewards: amount('1000000'),
                    },
                }),
                productInfo: noRateInfo,
                lifetimeSolanaRewards: '2500000000',
            });

            expect(screen.queryByText(TOTAL_REWARDS)).not.toBeInTheDocument();
        });
    });

    describe('rate', () => {
        const NOT_EARNING_RATE = '@earn/staking-position/rate-not-earning';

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

            expect(screen.getByTestId(NOT_EARNING_RATE)).toHaveTextContent(/^0\s?%$/);
            // The yearly rewards read the zero rate, not the product's 3 %, and the reward balance
            // is zero too.
            expect(screen.getAllByText(/^0 ADA$/)).toHaveLength(2);
            expect(screen.queryByText(/^3 ADA$/)).not.toBeInTheDocument();
        });

        it('shows a zero rate for a stake key without a pool', () => {
            renderInfoCard({
                account: adaAccount,
                descriptor: adaExternalProduct,
                position: externalPosition({
                    targets: [],
                    warnings: [{ code: 'no-stake-pool' }],
                }),
                productInfo: noRateInfo,
            });

            expect(screen.getByTestId(NOT_EARNING_RATE)).toHaveTextContent(/^0\s?%$/);
        });

        it('keeps the rate of a pool outside Suite unknown', () => {
            renderInfoCard({
                account: adaAccount,
                descriptor: adaExternalProduct,
                position: externalPosition(),
                productInfo: noRateInfo,
            });

            expect(screen.queryByTestId(NOT_EARNING_RATE)).not.toBeInTheDocument();
            expect(
                screen.getByText(messages.TR_EARN_NOT_AVAILABLE.defaultMessage),
            ).toBeInTheDocument();
        });
    });

    describe('estimated yearly rewards', () => {
        it('rates the restaked stake and the pending deposit, with their fiat value', () => {
            renderInfoCard({
                account: ethAccount,
                descriptor: ethProduct,
                position: mockStakedPosition(ethProduct.id, ONE_ETH, {
                    balances: {
                        ...ZERO_BALANCES,
                        staked: amount(ONE_ETH),
                        pending: amount(ONE_ETH),
                        rewards: amount('100000000000000000'),
                    },
                    targets: [target(ONE_ETH)],
                }),
                productInfo: mockStakingProductInfo({ rate: 4, nextRewardAt: null, targets: [] }),
            });

            expect(screen.getByText(ESTIMATED_YEARLY_REWARDS)).toBeInTheDocument();
            expect(screen.getByText(/0\.08 ETH/)).toBeInTheDocument();
            expect(screen.getByText(/240/)).toBeInTheDocument();
        });

        it('rates Tron on its votes only', () => {
            renderInfoCard({
                account: trxAccount,
                descriptor: trxProduct,
                position: mockStakedPosition(trxProduct.id, '100000000', {
                    targets: [target('40000000', 'sr1')],
                }),
                productInfo: mockStakingProductInfo({ rate: 10, nextRewardAt: null, targets: [] }),
            });

            expect(screen.getByText(/^4(\.00)? TRX$/)).toBeInTheDocument();
        });

        it('says N/A without a rate', () => {
            renderInfoCard({
                account: adaAccount,
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000', {
                    targets: [target('100000000', 'pool1')],
                }),
                productInfo: mockStakingProductInfo({
                    rate: null,
                    nextRewardAt: null,
                    rewardPeriodDays: null,
                    targets: [],
                }),
            });

            expect(screen.getByText(messages.TR_EARN_N_A.defaultMessage)).toBeInTheDocument();
        });
    });

    describe('next reward payout and reward cycle', () => {
        it('counts down to the dated payout of a position with stake', () => {
            renderInfoCard({
                account: ethAccount,
                descriptor: ethProduct,
                position: mockStakedPosition(ethProduct.id, ONE_ETH),
                productInfo: mockStakingProductInfo({
                    nextRewardAt: Date.now() + 3 * DAY_MS,
                    rewardPeriodDays: null,
                }),
            });

            expect(screen.getByText(NEXT_PAYOUT)).toBeInTheDocument();
            expect(screen.getByText('3 days')).toBeInTheDocument();
            expect(screen.queryByText(REWARD_CYCLE)).not.toBeInTheDocument();
        });

        it('says N/A for a dated payout the pending deposit activates after', () => {
            renderInfoCard({
                account: ethAccount,
                descriptor: ethProduct,
                position: mockStakedPosition(ethProduct.id, '0', {
                    status: 'activating',
                    balances: { ...ZERO_BALANCES, pending: amount(ONE_ETH) },
                    activations: [
                        {
                            amount: amount(ONE_ETH),
                            startedAt: null,
                            availableAt: Date.now() + 10 * DAY_MS,
                        },
                    ],
                }),
                productInfo: mockStakingProductInfo({
                    nextRewardAt: Date.now() + 3 * DAY_MS,
                    rewardPeriodDays: null,
                }),
            });

            expect(screen.getByText(NEXT_PAYOUT)).toBeInTheDocument();
            expect(screen.getByText(messages.TR_EARN_N_A.defaultMessage)).toBeInTheDocument();
        });

        it('shows the reward cycle of a product without a dated payout', () => {
            renderInfoCard({
                account: adaAccount,
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000'),
                productInfo: mockStakingProductInfo({ nextRewardAt: null, rewardPeriodDays: 5 }),
            });

            expect(screen.getByText(REWARD_CYCLE)).toBeInTheDocument();
            expect(screen.queryByText(NEXT_PAYOUT)).not.toBeInTheDocument();
            expect(screen.getByText('5 days')).toBeInTheDocument();
        });

        it('hides both rows for a product with neither', () => {
            renderInfoCard({
                account: trxAccount,
                descriptor: trxProduct,
                position: mockStakedPosition(trxProduct.id, '100000000'),
                productInfo: mockStakingProductInfo({ nextRewardAt: null, rewardPeriodDays: null }),
            });

            expect(screen.queryByText(NEXT_PAYOUT)).not.toBeInTheDocument();
            expect(screen.queryByText(REWARD_CYCLE)).not.toBeInTheDocument();
        });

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
        const REPRESENTATIVES = messages.TR_EARN_STAKING_DETAIL_TRON_REPRESENTATIVES.defaultMessage;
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

        it('names the representative the position votes for', () => {
            renderInfoCard({
                account: trxAccount,
                descriptor: trxProduct,
                position: votedPosition,
                productInfo: noRateInfo,
            });

            expect(screen.getByText(REPRESENTATIVES)).toBeInTheDocument();
            expect(screen.getByText('Luganodes')).toBeInTheDocument();
        });

        it('names a representative outside the offered ones by its address', () => {
            const OUTSIDE_REPRESENTATIVE = 'TOutsideRepresentativeAddress';

            renderInfoCard({
                account: trxAccount,
                descriptor: trxProduct,
                position: mockStakedPosition(trxProduct.id, HUNDRED_TRX, {
                    targets: [target(HUNDRED_TRX, OUTSIDE_REPRESENTATIVE)],
                    details: tronDetails,
                }),
                productInfo: noRateInfo,
            });

            expect(screen.getByText(REPRESENTATIVES)).toBeInTheDocument();
            expect(screen.getByText(OUTSIDE_REPRESENTATIVE)).toBeInTheDocument();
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
        const VOTING_DELEGATION = messages.TR_EARN_STAKING_DETAIL_VOTING_DELEGATION.defaultMessage;

        // The account's own data says nothing of the DRep, so the row can only read the position.
        const everstakeAccount = mockCardanoStakingAccount('everstakeMissingDrep');

        const EVERSTAKE_DREP_ID = 'drep1yt8p080ajks6zdnxd9z6a6q60p9sm9j5rl7tc63mfna8r6cnp4wr3';
        const everstakeVote: CardanoVote = {
            kind: 'provider',
            providerId: stakingProviderIdSchema.parse('everstake'),
            drepId: EVERSTAKE_DREP_ID,
        };

        // The product classifies the vote, so the row reads it and no DRep id.
        const delegatedPosition = (
            vote: CardanoVote | null,
            overrides: Partial<StakingPosition> = {},
        ) =>
            mockStakedPosition(adaProduct.id, '100000000', {
                lockup: 'liquid',
                operations: ['unstake', 'claim', 'vote'],
                details: {
                    kind: 'cardano-delegation',
                    poolId: 'pool1everstake',
                    drep: vote === null ? null : { id: vote.drepId, hasScript: false },
                    vote,
                },
                ...overrides,
            });

        it('hides the row off Cardano', () => {
            renderInfoCard({
                account: ethAccount,
                descriptor: ethProduct,
                position: mockStakedPosition(ethProduct.id, ONE_ETH),
                productInfo: noRateInfo,
            });

            expect(screen.queryByText(VOTING_DELEGATION)).not.toBeInTheDocument();
        });

        it.each([
            [
                'Abstain',
                { kind: 'abstain', drepId: 'drep_always_abstain' },
                'TR_STAKING_VOTE_ABSTAIN',
            ],
            [
                'No confidence',
                { kind: 'no-confidence', drepId: 'drep_always_no_confidence' },
                'TR_STAKING_VOTE_NO_CONFIDENCE',
            ],
            ['None', null, 'TR_STAKE_NONE'],
            [
                'Custom DRep',
                { kind: 'drep', drepId: 'drep1customdrep' },
                'TR_EARN_STAKING_DETAIL_CUSTOM_DREP',
            ],
            [
                'a provider the platform does not register',
                {
                    kind: 'provider',
                    providerId: stakingProviderIdSchema.parse('unknown'),
                    drepId: 'drep1unknownprovider',
                },
                'TR_EARN_STAKING_DETAIL_CUSTOM_DREP',
            ],
        ] as const)('names the current delegation %s', (_, vote, translationId) => {
            renderInfoCard({
                account: everstakeAccount,
                descriptor: adaProduct,
                position: delegatedPosition(vote),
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
                position: delegatedPosition(everstakeVote),
                productInfo: noRateInfo,
            });

            expect(screen.getByText(VOTING_DELEGATION)).toBeInTheDocument();
            expect(screen.getAllByText('Everstake')).toHaveLength(providerMentions + 1);
        });

        it('opens the change-delegate flow from the row', async () => {
            const { report } = renderInfoCard({
                account: everstakeAccount,
                descriptor: adaProduct,
                position: delegatedPosition(everstakeVote),
                productInfo: noRateInfo,
            });

            await userEvent.click(screen.getByText(VOTING_DELEGATION));

            expect(report).toHaveBeenCalledWith({
                type: events.stakingChangeDelegateEvent.name,
                payload: { action: 'continue', step: 'staking-dashboard', networkSymbol: 'ada' },
            });
        });

        it('keeps the row inert while a transaction is pending', async () => {
            const { report } = renderInfoCard({
                account: everstakeAccount,
                descriptor: adaProduct,
                position: delegatedPosition(null, {
                    operations: ['vote'],
                    pendingTransactions: [{ txid: 'stake-txid', operation: 'stake' }],
                }),
                productInfo: noRateInfo,
            });

            await userEvent.click(screen.getByText(VOTING_DELEGATION));

            expect(report).not.toHaveBeenCalled();
        });
    });
});
