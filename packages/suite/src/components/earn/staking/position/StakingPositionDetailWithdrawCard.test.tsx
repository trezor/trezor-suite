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
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { type MessageSystemState } from '@suite-common/message-system';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mock } from '@trezor/dependency-injection';
import { type VersionArray } from '@trezor/utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailWithdrawCard } from './StakingPositionDetailWithdrawCard';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ETH,
    SOL,
    TRX,
    ZERO_BALANCES,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    products,
    trxProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const BUTTON = '@earn/staking-position/withdraw-card/button';

const READY_TO_CLAIM = messages.TR_EARN_STAKING_DETAIL_UNSTAKED_AND_READY_TO_CLAIM.defaultMessage;
const READY_TO_WITHDRAW =
    messages.TR_EARN_STAKING_DETAIL_UNSTAKED_AND_READY_TO_WITHDRAW.defaultMessage;

const ONE_ETH = '1000000000000000000';
const HALF_ETH = '500000000000000000';
const HOUR_MS = 60 * 60 * 1000;

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });
const trxAccount = mockAccount({ symbol: TRX, descriptor: 'TRX' });

const solExternalProduct = mockStakingProductDescriptor({
    networkSymbol: SOL,
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    rewardsKind: 'expected',
    operations: [],
    isCountedInAccountTotals: false,
});

const sun = (trx: number) => amount(String(trx * 1_000_000));

const withdrawableEthPosition = (overrides: Partial<StakingPosition> = {}) =>
    mockStakedPosition(ethProduct.id, ONE_ETH, {
        balances: { ...ZERO_BALANCES, staked: amount(ONE_ETH), withdrawable: amount(HALF_ETH) },
        operations: ['stake', 'unstake', 'withdraw'],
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
        descriptors: [
            ...products.filter(({ id }) => id !== descriptor.id),
            descriptor,
            solExternalProduct,
        ],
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
            <StakingPositionDetailWithdrawCard />
        </StakingPositionDetailProvider>,
    );

    return { ...view, report };
};

describe('StakingPositionDetailWithdrawCard', () => {
    it('offers the unstaked amount to claim with its fiat value', async () => {
        const { report } = renderCard({
            account: ethAccount,
            descriptor: ethProduct,
            position: withdrawableEthPosition(),
        });

        expect(screen.getByText(READY_TO_CLAIM)).toBeInTheDocument();
        expect(screen.getByText(/0\.5 ETH/)).toBeInTheDocument();
        expect(screen.getByText(/1,500/)).toBeInTheDocument();

        const claimButton = screen.getByTestId(BUTTON);
        expect(claimButton).toHaveTextContent(messages.TR_EARN_STAKING_CLAIM.defaultMessage);
        expect(claimButton).toBeEnabled();

        await userEvent.click(claimButton);

        expect(report).toHaveBeenCalledWith({
            type: events.stakingClaimEvent.name,
            payload: { action: 'continue', step: 'staking-position', networkSymbol: 'eth' },
        });
    });

    it('disables the claim of a product the platform only shows', () => {
        renderCard({
            account: ethAccount,
            descriptor: {
                ...ethProduct,
                platforms: { desktop: { access: 'read-only' }, mobile: { access: 'read-only' } },
            },
            position: withdrawableEthPosition(),
        });

        expect(screen.getByTestId(BUTTON)).toBeDisabled();
    });

    it('counts a matured Tron unlock and offers the amount to withdraw', async () => {
        const nowMs = Date.now();
        const { report } = renderCard({
            account: trxAccount,
            descriptor: trxProduct,
            position: mockStakedPosition(trxProduct.id, String(100 * 1_000_000), {
                balances: {
                    ...ZERO_BALANCES,
                    staked: sun(100),
                    unstaking: sun(30),
                    withdrawable: sun(5),
                },
                unlocks: [
                    { amount: sun(10), availableAt: nowMs - 60_000 },
                    { amount: sun(20), availableAt: nowMs + HOUR_MS },
                ],
                operations: ['stake', 'unstake', 'withdraw', 'vote'],
            }),
        });

        expect(screen.getByText(READY_TO_WITHDRAW)).toBeInTheDocument();
        expect(screen.getByText(/^15(\.00)? TRX$/)).toBeInTheDocument();

        const withdrawButton = screen.getByTestId(BUTTON);
        expect(withdrawButton).toHaveTextContent(
            messages.TR_EARN_STAKING_TRX_WITHDRAW_TITLE.defaultMessage,
        );
        expect(withdrawButton).toBeEnabled();

        await userEvent.click(withdrawButton);

        expect(report).toHaveBeenCalledWith({
            type: events.stakingUnstakeEvent.name,
            payload: { action: 'continue', step: 'staking-position', networkSymbol: 'trx' },
        });
    });
});
