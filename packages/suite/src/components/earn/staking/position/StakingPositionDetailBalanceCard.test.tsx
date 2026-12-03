import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { messages } from '@suite/intl';
import { type GotoThunkDeps } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingProductDescriptor,
} from '@suite-common/earn-staking-common';
import { mockStakingProductInfo } from '@suite-common/earn-staking-common/mocks';
import { Feature, type MessageSystemState } from '@suite-common/message-system';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mock } from '@trezor/dependency-injection';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailBalanceCard } from './StakingPositionDetailBalanceCard';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ADA,
    ETH,
    adaProduct,
    createEarnStakingTableState,
    ethProduct,
    messageSystemWithStakeOff,
    mockAccount,
    mockStakedPosition,
} from '../../dashboard/staking/earnStakingTableTestState';

const EARN_MORE = '@earn/staking-position/earn-more';

const ONE_ETH = '1000000000000000000';

// The mocked product needs 0.11 ETH to stake with its fees.
const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH', availableBalance: ONE_ETH });
const poorEthAccount = mockAccount({
    symbol: ETH,
    descriptor: 'ETH',
    availableBalance: '100000000000000000',
});

const stakedEthPosition = mockStakedPosition(ethProduct.id, ONE_ETH, {
    operations: ['stake', 'unstake'],
});

type RenderParams = {
    account?: Account;
    descriptor?: StakingProductDescriptor;
    position?: StakingPosition | null;
    rate?: number | null;
    messageSystem?: MessageSystemState;
};

const renderBalanceCard = ({
    account = ethAccount,
    descriptor = ethProduct,
    position = stakedEthPosition,
    rate = 4,
    messageSystem,
}: RenderParams = {}) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        positions: { [account.key]: position === null ? [] : [position] },
        messageSystem,
    });
    const { services } = createTestCompositionRoot<
        { services: DesktopAnalyticsDep & GotoThunkDeps['services'] },
        MockSuiteState
    >({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({
            analytics: mockDesktopAnalytics(mock<DesktopAnalyticsDep['analytics']['report']>()),
            suiteRouterHistory: mockSuiteRouterHistory(),
        }),
    });

    return renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            <StakingPositionDetailBalanceCard />
        </StakingPositionDetailProvider>,
        {
            queryClient: mockStakingQueryClient({
                productInfo: { [descriptor.id]: mockStakingProductInfo({ rate }) },
            }),
        },
    );
};

describe('StakingPositionDetailBalanceCard', () => {
    describe('staked in full note', () => {
        const NOTE = messages.TR_EARN_STAKING_DETAIL_STAKED_IN_FULL_AUTOMATICALLY.defaultMessage;

        it('tells that a delegation stakes the whole balance, which stays spendable', () => {
            renderBalanceCard({
                account: mockAccount({ symbol: ADA, descriptor: 'ADA' }),
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000', { lockup: 'liquid' }),
            });

            expect(screen.getByText(NOTE)).toBeInTheDocument();
        });

        it.each([
            ['a locked stake', stakedEthPosition],
            ['an account that stakes nothing yet', null],
        ])('leaves the note off %s', (_, position) => {
            renderBalanceCard({ position });

            expect(screen.queryByText(NOTE)).not.toBeInTheDocument();
        });
    });

    describe('earn more', () => {
        it('offers to earn more on what a staking account could stake, with its fiat value', () => {
            renderBalanceCard();

            const earnMore = screen.getByTestId(EARN_MORE);
            expect(earnMore).toHaveTextContent(
                messages.TR_EARN_STAKING_DETAIL_EARN_MORE_TITLE.defaultMessage,
            );
            expect(earnMore).toHaveTextContent(/1(\.00)? ETH available/);
            expect(earnMore).toHaveTextContent('+0.04 ETH');
            expect(earnMore).toHaveTextContent(/\+\$120(\.00)? a year/);
        });

        it('offers to earn to an account that stakes nothing yet', () => {
            renderBalanceCard({ position: null });

            const earnMore = screen.getByTestId(EARN_MORE);
            expect(earnMore).toHaveTextContent(
                messages.TR_EARN_STAKING_DETAIL_EARN_TITLE.defaultMessage,
            );
            expect(earnMore).not.toHaveTextContent('+');
        });

        it('makes no offer below the minimum balance for staking with its fees', () => {
            renderBalanceCard({ account: poorEthAccount });

            expect(screen.queryByTestId(EARN_MORE)).not.toBeInTheDocument();
        });

        it('makes no offer while the stake is switched off remotely', () => {
            renderBalanceCard({ messageSystem: messageSystemWithStakeOff(Feature.stake.eth) });

            expect(screen.queryByTestId(EARN_MORE)).not.toBeInTheDocument();
        });

        it('makes no offer without a rate to estimate the rewards with', () => {
            renderBalanceCard({ rate: null });

            expect(screen.queryByTestId(EARN_MORE)).not.toBeInTheDocument();
        });

        it('makes no offer on a delegation that stakes the whole balance already', () => {
            renderBalanceCard({
                account: mockAccount({ symbol: ADA, descriptor: 'ADA', availableBalance: '1e9' }),
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000', {
                    lockup: 'liquid',
                    operations: ['stake', 'unstake', 'claim', 'vote'],
                }),
            });

            expect(screen.queryByTestId(EARN_MORE)).not.toBeInTheDocument();
        });
    });
});
