import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { messages } from '@suite/intl';
import { type GotoThunkDeps } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingProductDescriptor,
} from '@suite-common/earn-staking-common';
import { type MessageSystemState } from '@suite-common/message-system';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mock } from '@trezor/dependency-injection';
import { type VersionArray } from '@trezor/utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailClaimCard } from './StakingPositionDetailClaimCard';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ADA,
    ETH,
    TRX,
    ZERO_BALANCES,
    adaProduct,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    products,
    trxProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const CARD = '@earn/staking-position/claim-card';
const BUTTON = '@earn/staking-position/claim-card/button';

const STAKING_REWARDS = messages.TR_EARN_STAKING_DETAIL_STAKING_REWARDS.defaultMessage;
const VOTING_REWARDS = messages.TR_EARN_STAKING_TRX_VOTING_REWARDS.defaultMessage;

const ONE_ETH = '1000000000000000000';
const HOUR_MS = 60 * 60 * 1000;

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });
const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA' });
const trxAccount = mockAccount({ symbol: TRX, descriptor: 'TRX' });

const lovelace = (ada: number) => amount(String(ada * 1_000_000));
const sun = (trx: number) => amount(String(trx * 1_000_000));

const tronDetails = (
    rewardClaimAvailableAt: number | null,
): NonNullable<StakingPosition['details']> => ({
    kind: 'tron-staking',
    frozen: { energy: amount('0'), bandwidth: amount('0') },
    delegated: { energy: amount('0'), bandwidth: amount('0') },
    votingPower: amount('0'),
    unallocatedVotingPower: amount('0'),
    rewardClaimAvailableAt,
});

const cardanoPosition = (overrides: Partial<StakingPosition> = {}) =>
    mockStakedPosition(adaProduct.id, String(100 * 1_000_000), {
        lockup: 'liquid',
        balances: { ...ZERO_BALANCES, staked: lovelace(100), rewards: lovelace(0.5) },
        operations: ['unstake', 'claim', 'vote'],
        ...overrides,
    });

const tronPosition = (overrides: Partial<StakingPosition> = {}) =>
    mockStakedPosition(trxProduct.id, String(100 * 1_000_000), {
        balances: { ...ZERO_BALANCES, staked: sun(100), rewards: sun(3) },
        operations: ['stake', 'unstake', 'claim', 'vote'],
        details: tronDetails(null),
        ...overrides,
    });

type RenderParams = {
    account: Account;
    descriptor: StakingProductDescriptor;
    position: StakingPosition;
    messageSystem?: MessageSystemState;
    firmware?: VersionArray;
};

const renderCard = ({ account, descriptor, position, messageSystem, firmware }: RenderParams) => {
    const report = mock<DesktopAnalyticsDep['analytics']['report']>();
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        positions: { [account.key]: [position] },
        descriptors: [...products.filter(({ id }) => id !== descriptor.id), descriptor],
        messageSystem,
        firmware,
    });
    const { services } = createTestCompositionRoot<
        { services: DesktopAnalyticsDep & GotoThunkDeps['services'] },
        MockSuiteState
    >({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({
            analytics: mockDesktopAnalytics(report),
            suiteRouterHistory: mockSuiteRouterHistory(),
        }),
    });

    const view = renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            <StakingPositionDetailClaimCard />
        </StakingPositionDetailProvider>,
    );

    return { ...view, report };
};

describe('StakingPositionDetailClaimCard', () => {
    it('renders nothing for a product whose rewards are not claimed', () => {
        renderCard({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH, {
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount(ONE_ETH),
                    rewards: amount('250000000000000000'),
                },
            }),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it('offers the Cardano rewards to claim', async () => {
        const { report } = renderCard({
            account: adaAccount,
            descriptor: adaProduct,
            position: cardanoPosition(),
        });

        expect(screen.getByText(STAKING_REWARDS)).toBeInTheDocument();
        expect(screen.getByText(/0\.5 ADA/)).toBeInTheDocument();

        const claimButton = screen.getByTestId(BUTTON);
        expect(claimButton).toHaveTextContent(messages.TR_EARN_STAKING_CLAIM.defaultMessage);
        expect(claimButton).toBeEnabled();

        await userEvent.click(claimButton);

        expect(report).toHaveBeenCalledWith({
            type: events.stakingClaimEvent.name,
            payload: { action: 'continue', step: 'staking-position', networkSymbol: 'ada' },
        });
    });

    it('disables the claim of a product the platform only shows', () => {
        renderCard({
            account: adaAccount,
            descriptor: {
                ...adaProduct,
                platforms: { desktop: { access: 'read-only' }, mobile: { access: 'read-only' } },
            },
            position: cardanoPosition(),
        });

        expect(screen.getByTestId(BUTTON)).toBeDisabled();
    });

    it('disables the Tron claim during the reward cooldown', () => {
        renderCard({
            account: trxAccount,
            descriptor: trxProduct,
            position: tronPosition({
                operations: ['stake', 'unstake', 'vote'],
                details: tronDetails(Date.now() + HOUR_MS),
            }),
        });

        expect(screen.getByText(VOTING_REWARDS)).toBeInTheDocument();
        expect(screen.getByTestId(BUTTON)).toBeDisabled();
    });
});
