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
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingProductInfo } from '@suite-common/earn-staking-common/mocks';
import { type MessageSystemState } from '@suite-common/message-system';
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
    SOL,
    adaProduct,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    solProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const EARN_MORE = '@earn/staking-position/earn-more';

const ONE_ETH = '1000000000000000000';

// A message as the app shows it, so the assertions follow the copy when it changes.
const getMessage = (
    message: { defaultMessage: string },
    values: Record<string, string> = {},
): string =>
    Object.entries(values).reduce(
        (text, [key, value]) => text.replace(`{${key}}`, value),
        message.defaultMessage,
    );

const MINIMUM_BALANCE_TITLE = messages.TR_EARN_STAKING_DETAIL_MINIMUM_BALANCE_TITLE;
const MINIMUM_BALANCE_MORE_TITLE = messages.TR_EARN_STAKING_DETAIL_MINIMUM_BALANCE_MORE_TITLE;
const MINIMUM_BALANCE_BREAKDOWN = messages.TR_EARN_STAKING_DETAIL_MINIMUM_BALANCE_BREAKDOWN;

// The mocked product needs 0.11 ETH to stake with its fees.
const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH', availableBalance: ONE_ETH });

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

        const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA' });
        const pool = {
            address: 'pool1',
            providerId: stakingProviderIdSchema.parse('everstake'),
            amount: amount('100000000'),
        };

        it('tells that a delegation stakes the whole balance, which stays spendable', () => {
            renderBalanceCard({
                account: adaAccount,
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000', {
                    lockup: 'liquid',
                    targets: [pool],
                }),
            });

            expect(screen.getByText(NOTE)).toBeInTheDocument();
        });

        it('tells nothing of a registered key that delegates to no pool', () => {
            renderBalanceCard({
                account: adaAccount,
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000', {
                    lockup: 'liquid',
                    targets: [],
                    warnings: [{ code: 'no-stake-pool' }],
                }),
            });

            expect(screen.queryByText(NOTE)).not.toBeInTheDocument();
        });

        it('tells nothing of an account that does not delegate', () => {
            renderBalanceCard({ account: adaAccount, descriptor: adaProduct, position: null });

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

        it('names the balance a stake needs and what it is made of to an account short of it', () => {
            renderBalanceCard({
                account: mockAccount({
                    symbol: ETH,
                    descriptor: 'ETH',
                    availableBalance: '50000000000000000',
                }),
                position: null,
            });

            const earnMore = screen.getByTestId(EARN_MORE);
            expect(earnMore).toHaveTextContent(
                getMessage(MINIMUM_BALANCE_TITLE, { amount: '0.11 ETH' }),
            );
            expect(earnMore).not.toHaveTextContent(
                getMessage(MINIMUM_BALANCE_MORE_TITLE, { amount: '0.11 ETH' }),
            );
            expect(earnMore).toHaveTextContent(
                getMessage(MINIMUM_BALANCE_BREAKDOWN, {
                    minimumStake: '0.1 ETH',
                    feeReserve: '0.01 ETH',
                }),
            );
            expect(earnMore).not.toHaveTextContent('a year');
        });

        it('asks a staking account short of the balance for it to stake more', () => {
            renderBalanceCard({
                account: mockAccount({
                    symbol: ETH,
                    descriptor: 'ETH',
                    availableBalance: '50000000000000000',
                }),
            });

            expect(screen.getByTestId(EARN_MORE)).toHaveTextContent(
                getMessage(MINIMUM_BALANCE_MORE_TITLE, { amount: '0.11 ETH' }),
            );
        });

        it('names only the minimum stake where the product keeps nothing for fees', () => {
            renderBalanceCard({
                account: mockAccount({
                    symbol: SOL,
                    descriptor: 'SOL',
                    availableBalance: '500000000',
                }),
                descriptor: solProduct,
                position: null,
            });

            // The formatter puts a non-breaking space between the amount and its symbol.
            expect(screen.getByTestId(EARN_MORE).textContent?.replace(/\s+/g, ' ')).toBe(
                getMessage(MINIMUM_BALANCE_TITLE, { amount: '1.00 SOL' }),
            );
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
