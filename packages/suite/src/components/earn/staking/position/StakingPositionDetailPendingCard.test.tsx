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

import { StakingPositionDetailPendingCard } from './StakingPositionDetailPendingCard';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ETH,
    TRX,
    ZERO_BALANCES,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    trxProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const CARD = '@earn/staking-position/pending-card';
const DAY_MS = 24 * 60 * 60 * 1000;
const NOW_MS = 1_700_000_000_000;

const intl = createIntl({ locale: 'en' });
const entryPeriodDaysMessage: MessageDescriptor =
    messages.TR_EARN_STAKING_DETAIL_STAKING_ACTIVATION_DAYS;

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
            <StakingPositionDetailPendingCard />
        </StakingPositionDetailProvider>,
        { queryClient },
    );
};

describe('StakingPositionDetailPendingCard', () => {
    beforeEach(() => {
        jest.useFakeTimers({ legacyFakeTimers: false, now: NOW_MS });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('counts down a dated Ethereum activation and steps through the entry period once expanded', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

        renderCard({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH, {
                balances: { ...ZERO_BALANCES, staked: amount(ONE_ETH), pending: amount(HALF_ETH) },
                activations: [
                    {
                        amount: amount(HALF_ETH),
                        startedAt: null,
                        availableAt: NOW_MS + 72 * DAY_MS,
                    },
                ],
            }),
        });

        const toggle = screen.getByTestId(`${CARD}/toggle`);
        expect(toggle).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_TOTAL_STAKE_PENDING.defaultMessage,
        );
        expect(within(toggle).getByText(/0\.5 ETH/)).toBeInTheDocument();
        expect(screen.queryByTestId(`${CARD}/steps`)).not.toBeInTheDocument();

        await user.click(toggle);

        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMED.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/entry-step`)).toHaveTextContent(
            intl.formatMessage(entryPeriodDaysMessage, { count: 72 }),
        );
        expect(screen.getByTestId(`${CARD}/earning-step`)).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_STAKED_AND_RECEIVING_REWARDS.defaultMessage,
        );
    });

    it('shows a confirming first Tron freeze with its transaction step alone, and nothing once the chain has it', () => {
        const trxAccount = mockAccount({ symbol: TRX, descriptor: 'TRX' });

        const { unmount } = renderCard({
            account: trxAccount,
            descriptor: trxProduct,
            position: mockStakedPosition(trxProduct.id, '0', {
                status: 'activating',
                operations: [],
                pendingTransactions: [{ txid: 'freeze-txid', operation: 'stake' }],
            }),
        });

        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMING.defaultMessage,
        );
        expect(screen.queryByTestId(`${CARD}/entry-step`)).not.toBeInTheDocument();
        expect(screen.getByTestId(`${CARD}/earning-step`)).toHaveTextContent(
            messages.TR_EARN_STAKING_STAKED.defaultMessage,
        );

        unmount();
        // The chain reports the stake before the transaction confirms, so the balance takes over.
        renderCard({
            account: trxAccount,
            descriptor: trxProduct,
            position: mockStakedPosition(trxProduct.id, '100000000', {
                pendingTransactions: [{ txid: 'freeze-txid', operation: 'stake' }],
            }),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it('shows a confirming stake the pool does not report as pending yet, with its steps open', () => {
        renderCard({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, '0', {
                status: 'activating',
                pendingTransactions: [{ txid: 'stake-txid', operation: 'stake' }],
            }),
        });

        const toggle = screen.getByTestId(`${CARD}/toggle`);
        expect(toggle).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_TOTAL_STAKE_PENDING.defaultMessage,
        );
        expect(within(toggle).queryByText(/ETH/)).not.toBeInTheDocument();
        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMING.defaultMessage,
        );
    });
});
