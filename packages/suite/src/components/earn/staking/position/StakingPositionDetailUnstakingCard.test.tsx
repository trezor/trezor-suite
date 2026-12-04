import '@suite-common/test-utils/globalOverrides';

import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { messages } from '@suite/intl';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingProductDescriptor,
    type StakingProductInfo,
} from '@suite-common/earn-staking-common';
import { mockStakingProductInfo } from '@suite-common/earn-staking-common/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailUnstakingCard } from './StakingPositionDetailUnstakingCard';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ADA,
    ETH,
    SOL,
    ZERO_BALANCES,
    adaProduct,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    solProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const CARD = '@earn/staking-position/unstaking-card';
const DAY_MS = 24 * 60 * 60 * 1000;
const NOW_MS = 1_700_000_000_000;

const ONE_ETH = '1000000000000000000';
const HALF_ETH = '500000000000000000';

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });
const solAccount = mockAccount({ symbol: SOL, descriptor: 'SOL' });
const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA' });

type RenderParams = {
    account: Account;
    descriptor: StakingProductDescriptor;
    position: StakingPosition;
    productInfo?: StakingProductInfo;
};

const renderCard = ({ account, descriptor, position, productInfo }: RenderParams) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        positions: { [account.key]: [position] },
    });
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });
    const queryClient = mockStakingQueryClient({
        productInfo: productInfo === undefined ? {} : { [descriptor.id]: productInfo },
    });

    return renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            <StakingPositionDetailUnstakingCard />
        </StakingPositionDetailProvider>,
        { queryClient },
    );
};

describe('StakingPositionDetailUnstakingCard', () => {
    beforeEach(() => {
        jest.useFakeTimers({ legacyFakeTimers: false, now: NOW_MS });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('counts down a dated Ethereum unlock and steps through the pool exit once expanded', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

        renderCard({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH, {
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount(ONE_ETH),
                    unstaking: amount(HALF_ETH),
                },
                unlocks: [{ amount: amount(HALF_ETH), availableAt: NOW_MS + 10 * DAY_MS }],
            }),
        });

        const toggle = screen.getByTestId(`${CARD}/toggle`);
        expect(toggle).toHaveTextContent(messages.TR_STAKE_UNSTAKING.defaultMessage);
        expect(toggle).toHaveTextContent(/10 days/);
        expect(within(toggle).getByText(/0\.5 ETH/)).toBeInTheDocument();
        expect(screen.queryByTestId(`${CARD}/steps`)).not.toBeInTheDocument();

        await user.click(toggle);

        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMED.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/exit-step`)).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_LEAVING_STAKING_POOL.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/exit-step`)).toHaveTextContent(/10 days/);
        expect(screen.getByTestId(`${CARD}/claim-step`)).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_UNSTAKED_AND_READY_TO_CLAIM.defaultMessage,
        );
    });

    it('reads the exit period of the product for an undated Solana unlock', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

        renderCard({
            account: solAccount,
            descriptor: solProduct,
            position: mockStakedPosition(solProduct.id, '3000000000', {
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount('3000000000'),
                    unstaking: amount('1000000000'),
                },
                unlocks: [{ amount: amount('1000000000'), availableAt: null }],
            }),
            productInfo: mockStakingProductInfo({ exitPeriodDays: 2 }),
        });

        expect(screen.getByTestId(`${CARD}/toggle`)).toHaveTextContent(/2 days/);

        await user.click(screen.getByTestId(`${CARD}/toggle`));

        expect(screen.getByTestId(`${CARD}/exit-step`)).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_STAKING_DEACTIVATION.defaultMessage,
        );
    });

    it('keeps the transaction step active while the unstake is confirming', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

        renderCard({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH, {
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount(ONE_ETH),
                    unstaking: amount(HALF_ETH),
                },
                unlocks: [{ amount: amount(HALF_ETH), availableAt: null }],
                pendingTransactions: [{ txid: 'unstake-txid', operation: 'unstake' }],
            }),
        });

        await user.click(screen.getByTestId(`${CARD}/toggle`));

        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMING.defaultMessage,
        );
    });

    it('renders nothing while nothing is unstaking', () => {
        renderCard({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it('renders nothing for a Cardano delegation, which has no unstaking state', () => {
        renderCard({
            account: adaAccount,
            descriptor: adaProduct,
            position: mockStakedPosition(adaProduct.id, '100000000', {
                lockup: 'liquid',
                balances: { ...ZERO_BALANCES, staked: amount('100000000') },
            }),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });
});
