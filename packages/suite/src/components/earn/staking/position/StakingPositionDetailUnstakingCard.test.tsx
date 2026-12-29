import '@suite-common/test-utils/globalOverrides';

import { type MessageDescriptor, createIntl } from 'react-intl';

import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { messages } from '@suite/intl';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingProductDescriptor,
    type StakingProductInfo,
} from '@suite-common/earn-staking-common';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailUnstakingCard } from './StakingPositionDetailUnstakingCard';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ETH,
    ZERO_BALANCES,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
} from '../../dashboard/staking/earnStakingTableTestState';

const CARD = '@earn/staking-position/unstaking-card';
const DAY_MS = 24 * 60 * 60 * 1000;
const NOW_MS = 1_700_000_000_000;

const intl = createIntl({ locale: 'en' });
const leavingStakingPoolDaysMessage: MessageDescriptor =
    messages.TR_EARN_STAKING_DETAIL_STAKING_DEACTIVATION_DAYS;

const ONE_ETH = '1000000000000000000';
const HALF_ETH = '500000000000000000';

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });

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
        expect(toggle).toHaveTextContent(messages.TR_EARN_STAKING_UNSTAKING.defaultMessage);
        // The exit step tells the days, so the title does not repeat them.
        expect(toggle).not.toHaveTextContent(/days/);
        expect(within(toggle).getByText(/0\.5 ETH/)).toBeInTheDocument();
        expect(screen.queryByTestId(`${CARD}/steps`)).not.toBeInTheDocument();

        await user.click(toggle);

        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMED.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/exit-step`)).toHaveTextContent(
            intl.formatMessage(leavingStakingPoolDaysMessage, { count: 10 }),
        );
        expect(screen.getByTestId(`${CARD}/claim-step`)).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_UNSTAKED_AND_READY_TO_CLAIM.defaultMessage,
        );
    });
});
