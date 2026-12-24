import '@suite-common/test-utils/globalOverrides';

import { type MessageDescriptor, createIntl } from 'react-intl';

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
    ZERO_BALANCES,
    adaProduct,
    amount,
    createEarnStakingTableState,
    mockAccount,
    mockStakedPosition,
    products,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

const CARD = '@earn/staking-position/cardano-pending-card';

const POOL_ID = 'pool1sysgx87cwxnqy0pqn8g97gdhd0dmre9rw3jvpn2k7apuwa7cgkn';
const HUNDRED_ADA = '100000000';

const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA' });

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
        details: { kind: 'cardano-delegation', poolId: POOL_ID, drep: null, voteDelegation: null },
        ...overrides,
    });

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

type ActivationParams = { startedAt?: number; availableAt?: number };

// Delegated an hour ago and activating for the longest activation unless a test dates it otherwise.
const activation = ({
    startedAt = Date.now() - HOUR_MS,
    availableAt = startedAt + 10 * DAY_MS,
}: ActivationParams = {}): StakingPosition['activations'] => [
    { amount: amount(HUNDRED_ADA), startedAt, availableAt },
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

const TITLE_ACTIVATING = messages.TR_EARN_STAKING_DETAIL_DELEGATION_ACTIVATING.defaultMessage;
const TITLE_AWAITING = messages.TR_EARN_STAKING_DETAIL_AWAITING_FIRST_REWARD.defaultMessage;

const intl = createIntl({ locale: 'en' });
const usuallyDaysAfterDelegationMessage: MessageDescriptor =
    messages.TR_EARN_STAKING_DETAIL_USUALLY_DAYS_AFTER_DELEGATION;
const usuallyDaysAfterDelegation = (minDays: number, maxDays: number) =>
    intl.formatMessage(usuallyDaysAfterDelegationMessage, { minDays, maxDays });

describe('CardanoPendingCard', () => {
    it('steps a confirming first stake through the transaction, the activation and the first reward', async () => {
        const user = userEvent.setup();

        renderCard({
            position: mockStakedPosition(adaProduct.id, '0', {
                status: 'activating',
                lockup: 'liquid',
                balances: { ...ZERO_BALANCES, pending: amount(HUNDRED_ADA) },
                pendingTransactions: [{ txid: 'stake-txid', operation: 'stake' }],
                details: {
                    kind: 'cardano-delegation',
                    poolId: null,
                    drep: null,
                    voteDelegation: null,
                },
            }),
        });

        const toggle = screen.getByTestId(`${CARD}/toggle`);
        expect(toggle).toHaveTextContent(TITLE_ACTIVATING);
        expect(toggle).toHaveTextContent(/100(\.0+)? ADA/);

        await user.click(toggle);

        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMING.defaultMessage,
        );
        const activationStep = screen.getByTestId(`${CARD}/activation-step`);
        expect(activationStep).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_ACTIVATING_STAKE.defaultMessage,
        );
        expect(activationStep).toHaveTextContent(usuallyDaysAfterDelegation(5, 10));

        const earningStep = screen.getByTestId(`${CARD}/earning-step`);
        expect(earningStep).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_FIRST_REWARD.defaultMessage,
        );
        expect(earningStep).toHaveTextContent(usuallyDaysAfterDelegation(15, 20));
    });

    it('keeps a confirmed delegation activating through the longest activation', async () => {
        const user = userEvent.setup();

        renderCard({ position: delegatedPosition(adaProduct, { activations: activation() }) });

        const toggle = screen.getByTestId(`${CARD}/toggle`);
        expect(toggle).toHaveTextContent(TITLE_ACTIVATING);

        await user.click(toggle);

        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMED.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/activation-step`)).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_ACTIVATING_STAKE.defaultMessage,
        );
    });

    // The first reward comes two epochs after the activation, so the card waits for it past it.
    it('waits for the first reward of a delegation that activated without one yet', async () => {
        const user = userEvent.setup();

        renderCard({
            position: delegatedPosition(adaProduct, {
                activations: activation({ startedAt: Date.now() - 12 * DAY_MS }),
            }),
        });

        const toggle = screen.getByTestId(`${CARD}/toggle`);
        expect(toggle).toHaveTextContent(TITLE_AWAITING);

        await user.click(toggle);

        expect(screen.getByTestId(`${CARD}/activation-step`)).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_STAKE_ACTIVATED.defaultMessage,
        );
        const earningStep = screen.getByTestId(`${CARD}/earning-step`);
        expect(earningStep).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_FIRST_REWARD.defaultMessage,
        );
        expect(earningStep).toHaveTextContent(usuallyDaysAfterDelegation(15, 20));
    });

    it('ends with a delegation that earned nothing by the latest first reward', () => {
        renderCard({
            position: delegatedPosition(adaProduct, {
                activations: activation({ startedAt: Date.now() - 21 * DAY_MS }),
            }),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it('waits no longer than the activation while the product periods are not known', () => {
        renderCard({
            position: delegatedPosition(adaProduct, {
                activations: activation({ startedAt: Date.now() - 12 * DAY_MS }),
            }),
            isProductInfoCached: false,
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });
});
