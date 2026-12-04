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
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { Feature, type MessageSystemState } from '@suite-common/message-system';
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
    messageSystemWithStakeOff,
    mockAccount,
    mockStakedPosition,
    products,
    trxProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const CARD = '@earn/staking-position/claim-card';
const BUTTON = '@earn/staking-position/claim-card/button';

const STAKING_REWARDS = messages.TR_EARN_STAKING_DETAIL_STAKING_REWARDS.defaultMessage;
const VOTING_REWARDS = messages.TR_EARN_TRON_VOTING_REWARDS.defaultMessage;

const ONE_ETH = '1000000000000000000';
const HOUR_MS = 60 * 60 * 1000;

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });
const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA' });
const trxAccount = mockAccount({ symbol: TRX, descriptor: 'TRX' });

// The shared Cardano product registers only its stake with the message system.
const adaClaimSwitchProduct = mockStakingProductDescriptor({
    ...adaProduct,
    messageSystemFeatures: { stake: Feature.stake.ada, claim: Feature.claim.ada },
});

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
    it('renders nothing without claimable rewards', () => {
        renderCard({
            account: adaAccount,
            descriptor: adaProduct,
            position: cardanoPosition({
                balances: { ...ZERO_BALANCES, staked: lovelace(100) },
                operations: ['unstake', 'vote'],
            }),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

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
        expect(claimButton).toHaveTextContent(messages.TR_STAKE_CLAIM.defaultMessage);
        expect(claimButton).toBeEnabled();

        await userEvent.click(claimButton);

        expect(report).toHaveBeenCalledWith({
            type: events.stakingClaimEvent.name,
            payload: { action: 'continue', step: 'staking-dashboard', networkSymbol: 'ada' },
        });
    });

    it('disables the Cardano claim until the voting rights are delegated', () => {
        renderCard({
            account: adaAccount,
            descriptor: adaProduct,
            position: cardanoPosition({
                operations: ['vote'],
                warnings: [{ code: 'missing-drep' }],
            }),
        });

        expect(screen.getByText(STAKING_REWARDS)).toBeInTheDocument();
        expect(screen.getByTestId(BUTTON)).toBeDisabled();
    });

    it('disables the Cardano claim while a transaction is pending', () => {
        renderCard({
            account: adaAccount,
            descriptor: adaProduct,
            position: cardanoPosition({
                operations: ['vote'],
                pendingTransactions: [{ txid: 'stake-txid', operation: 'stake' }],
            }),
        });

        expect(screen.getByTestId(BUTTON)).toBeDisabled();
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

    it('disables the Cardano claim when the message system switches it off', () => {
        renderCard({
            account: adaAccount,
            descriptor: adaClaimSwitchProduct,
            position: cardanoPosition(),
            messageSystem: messageSystemWithStakeOff(Feature.claim.ada),
        });

        expect(screen.getByTestId(BUTTON)).toBeDisabled();
    });

    it('offers the Tron voting rewards to claim', async () => {
        const { report } = renderCard({
            account: trxAccount,
            descriptor: trxProduct,
            position: tronPosition(),
        });

        expect(screen.getByText(VOTING_REWARDS)).toBeInTheDocument();
        expect(screen.getByText(/^3(\.00)? TRX$/)).toBeInTheDocument();

        const claimButton = screen.getByTestId(BUTTON);
        expect(claimButton).toBeEnabled();

        await userEvent.click(claimButton);

        expect(report).toHaveBeenCalledWith({
            type: events.stakingClaimEvent.name,
            payload: { action: 'continue', step: 'staking-dashboard', networkSymbol: 'trx' },
        });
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

    it('asks for a firmware update below the Tron minimum firmware instead of opening the flow', async () => {
        const { report } = renderCard({
            account: trxAccount,
            descriptor: trxProduct,
            position: tronPosition(),
            firmware: [2, 12, 1],
        });

        const claimButton = screen.getByTestId(BUTTON);
        expect(claimButton).toBeEnabled();

        await userEvent.click(claimButton);

        expect(
            screen.getByText(
                messages.TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_HEADING.defaultMessage,
            ),
        ).toBeInTheDocument();
        expect(report).not.toHaveBeenCalled();
    });
});
