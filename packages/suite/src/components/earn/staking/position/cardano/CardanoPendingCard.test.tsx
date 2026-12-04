import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { messages } from '@suite/intl';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingProductDescriptor,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { CardanoPendingCard } from './CardanoPendingCard';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import {
    ADA,
    ETH,
    ZERO_BALANCES,
    adaProduct,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    products,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

const CARD = '@earn/staking-position/cardano-pending-card';

const POOL_ID = 'pool1sysgx87cwxnqy0pqn8g97gdhd0dmre9rw3jvpn2k7apuwa7cgkn';
const HUNDRED_ADA = '100000000';
const ONE_ETH = '1000000000000000000';

const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA' });
const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });

const adaExternalProduct = mockStakingProductDescriptor({
    networkSymbol: ADA,
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    operations: ['unstake', 'claim', 'vote'],
    options: [],
    consentKey: null,
    messageSystemFeatures: {},
});

const delegatedPosition = (
    descriptor: StakingProductDescriptor,
    overrides: Partial<StakingPosition> = {},
) =>
    mockStakedPosition(descriptor.id, HUNDRED_ADA, {
        lockup: 'liquid',
        targets: [
            { address: POOL_ID, providerId: descriptor.providerId, amount: amount(HUNDRED_ADA) },
        ],
        details: { kind: 'cardano-delegation', poolId: POOL_ID, drep: null, vote: null },
        ...overrides,
    });

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Dated from an hour ago to the longest activation unless a test ends it otherwise.
const activation = (availableAt = Date.now() + 9 * DAY_MS): StakingPosition['activations'] => [
    { amount: amount(HUNDRED_ADA), startedAt: Date.now() - HOUR_MS, availableAt },
];

const adaProductInfo = mockStakingProductInfo({ entryPeriodDays: 10, rewardPeriodDays: 5 });

type RenderParams = {
    account?: Account;
    descriptor?: StakingProductDescriptor;
    position: StakingPosition;
    /** Cached for the product unless a test leaves it out. */
    isProductInfoCached?: boolean;
};

const renderCard = ({
    account = adaAccount,
    descriptor = adaProduct,
    position,
    isProductInfoCached = true,
}: RenderParams) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        positions: { [account.key]: [position] },
        descriptors: [...products, adaExternalProduct],
    });
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });

    return renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            <CardanoPendingCard />
        </StakingPositionDetailProvider>,
        {
            queryClient: mockStakingQueryClient({
                productInfo: isProductInfoCached ? { [descriptor.id]: adaProductInfo } : {},
            }),
        },
    );
};

describe('CardanoPendingCard', () => {
    it('steps a confirming first stake through the transaction and the activation', async () => {
        const user = userEvent.setup();

        renderCard({
            position: mockStakedPosition(adaProduct.id, '0', {
                status: 'activating',
                lockup: 'liquid',
                balances: { ...ZERO_BALANCES, pending: amount(HUNDRED_ADA) },
                pendingTransactions: [{ txid: 'stake-txid', operation: 'stake' }],
                details: { kind: 'cardano-delegation', poolId: null, drep: null, vote: null },
            }),
        });

        const toggle = screen.getByTestId(`${CARD}/toggle`);
        expect(toggle).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_TOTAL_STAKE_PENDING.defaultMessage,
        );
        expect(toggle).toHaveTextContent(/100(\.0+)? ADA/);

        await user.click(toggle);

        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMING.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/activation-step`)).toHaveTextContent(
            messages.TR_STAKE_ACTIVATION_PERIOD.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/activation-step`)).toHaveTextContent(/5–10 days/);
        expect(screen.getByTestId(`${CARD}/earning-step`)).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_STAKED_AND_RECEIVING_REWARDS.defaultMessage,
        );
    });

    it('names no days until the product info is cached', async () => {
        const user = userEvent.setup();

        renderCard({
            position: delegatedPosition(adaProduct, { activations: activation() }),
            isProductInfoCached: false,
        });

        await user.click(screen.getByTestId(`${CARD}/toggle`));

        expect(screen.getByTestId(`${CARD}/activation-step`)).toHaveTextContent(
            messages.TR_STAKE_ACTIVATION_PERIOD.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/activation-step`)).not.toHaveTextContent(/days/);
    });

    it('keeps a confirmed delegation in its activation until the first reward', async () => {
        const user = userEvent.setup();

        renderCard({
            position: delegatedPosition(adaProduct, { activations: activation() }),
        });

        const toggle = screen.getByTestId(`${CARD}/toggle`);
        expect(toggle).toHaveTextContent(/100(\.0+)? ADA/);

        await user.click(toggle);

        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMED.defaultMessage,
        );
    });

    it('ends the activation of a delegation that earned nothing past the longest activation', () => {
        renderCard({
            position: delegatedPosition(adaProduct, {
                activations: activation(Date.now() - HOUR_MS),
            }),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it('shows a stake confirming on a position of another pool, as an update of the provider is', () => {
        renderCard({
            descriptor: adaExternalProduct,
            position: delegatedPosition(adaExternalProduct, {
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount(HUNDRED_ADA),
                    rewards: amount('500000'),
                },
                pendingTransactions: [{ txid: 'stake-txid', operation: 'stake' }],
            }),
        });

        expect(screen.getByTestId(CARD)).toBeInTheDocument();
    });

    it('renders nothing once the delegation has earned a reward', () => {
        renderCard({
            position: delegatedPosition(adaProduct, {
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount(HUNDRED_ADA),
                    rewards: amount('500000'),
                },
            }),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it('renders nothing for a delegation the position dates no activation of, as after a claim', () => {
        renderCard({
            position: delegatedPosition(adaProduct),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it.each(['claim', 'vote', 'unstake'] as const)(
        'renders nothing while a %s confirms',
        operation => {
            renderCard({
                position: delegatedPosition(adaProduct, {
                    pendingTransactions: [{ txid: `${operation}-txid`, operation }],
                }),
            });

            expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
        },
    );

    it('renders nothing for a delegation to a pool Suite does not offer', () => {
        renderCard({
            descriptor: adaExternalProduct,
            position: delegatedPosition(adaExternalProduct),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it('renders nothing for a registered stake key without a pool', () => {
        renderCard({
            descriptor: adaExternalProduct,
            position: delegatedPosition(adaExternalProduct, { targets: [] }),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it('renders nothing off Cardano', () => {
        renderCard({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH, {
                balances: { ...ZERO_BALANCES, pending: amount(ONE_ETH) },
                pendingTransactions: [{ txid: 'stake-txid', operation: 'stake' }],
            }),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });
});
