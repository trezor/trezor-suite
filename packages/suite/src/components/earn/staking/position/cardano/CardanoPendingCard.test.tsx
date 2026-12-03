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
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import { type Account, type WalletAccountTransaction } from '@suite-common/wallet-types';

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
        details: { kind: 'cardano-delegation', poolId: POOL_ID, drep: null, vote: null },
        ...overrides,
    });

const confirmedTransaction = (
    subtype: NonNullable<WalletAccountTransaction['cardanoSpecific']>['subtype'],
) =>
    testMocks.getWalletTransaction({
        descriptor: adaAccount.descriptor,
        deviceState: adaAccount.deviceState,
        symbol: adaAccount.symbol,
        txid: `${subtype}-txid`,
        blockHeight: 100,
        cardanoSpecific: { subtype, withdrawal: undefined, deposit: undefined },
    });

type RenderParams = {
    account?: Account;
    descriptor?: StakingProductDescriptor;
    position: StakingPosition;
    transactions?: WalletAccountTransaction[];
};

const renderCard = ({
    account = adaAccount,
    descriptor = adaProduct,
    position,
    transactions = [],
}: RenderParams) => {
    const stakingState = createEarnStakingTableState({
        accounts: [account],
        positions: { [account.key]: [position] },
        descriptors: [...products, adaExternalProduct],
    });
    const initialState: MockSuiteState = {
        ...stakingState,
        wallet: {
            ...stakingState.wallet,
            transactions: {
                ...stakingState.wallet.transactions,
                transactions: { [account.key]: transactions },
            },
        },
    };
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
        { queryClient: mockStakingQueryClient() },
    );
};

describe('CardanoPendingCard', () => {
    it('steps a confirming first stake through the transaction, the activation and the first reward', async () => {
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
            messages.TR_EARN_STAKING_DETAIL_DELEGATION_ACTIVATING.defaultMessage,
        );
        expect(toggle).toHaveTextContent(/100(\.0+)? ADA/);

        await user.click(toggle);

        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMING.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/activation-step`)).toHaveTextContent(
            /Activating stake\s*Usually 5–10 days after delegation/,
        );
        expect(screen.getByTestId(`${CARD}/earning-step`)).toHaveTextContent(
            /First reward\s*Usually 15–20 days after delegation/,
        );
    });

    it('keeps a confirmed delegation in its activation until the first reward', async () => {
        const user = userEvent.setup();

        renderCard({
            position: delegatedPosition(adaProduct),
            transactions: [confirmedTransaction('stake_delegation')],
        });

        const toggle = screen.getByTestId(`${CARD}/toggle`);
        expect(toggle).toHaveTextContent(/100(\.0+)? ADA/);

        await user.click(toggle);

        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMED.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/activation-step`)).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_ACTIVATING_STAKE.defaultMessage,
        );
    });

    it('renders nothing after a claim, which empties the reward balance of an active delegation', () => {
        renderCard({
            position: delegatedPosition(adaProduct),
            transactions: [confirmedTransaction('withdrawal')],
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });
});
