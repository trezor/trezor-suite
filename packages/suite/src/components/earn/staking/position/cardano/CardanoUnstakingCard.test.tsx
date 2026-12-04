import '@suite-common/test-utils/globalOverrides';

import { screen, within } from '@testing-library/react';

import { messages } from '@suite/intl';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingProductDescriptor,
} from '@suite-common/earn-staking-common';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { CardanoUnstakingCard } from './CardanoUnstakingCard';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import {
    ADA,
    ETH,
    adaProduct,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

const CARD = '@earn/staking-position/cardano-unstaking-card';

const HUNDRED_ADA = '100000000';
const ONE_ETH = '1000000000000000000';

const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA' });
const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });

type RenderParams = {
    account?: Account;
    descriptor?: StakingProductDescriptor;
    position: StakingPosition;
};

const renderCard = ({ account = adaAccount, descriptor = adaProduct, position }: RenderParams) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        positions: { [account.key]: [position] },
    });
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });

    return renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            <CardanoUnstakingCard />
        </StakingPositionDetailProvider>,
        { queryClient: mockStakingQueryClient() },
    );
};

describe('CardanoUnstakingCard', () => {
    it('shows a confirming unstake and what it returns, with its steps open', () => {
        renderCard({
            position: mockStakedPosition(adaProduct.id, HUNDRED_ADA, {
                lockup: 'liquid',
                pendingTransactions: [{ txid: 'unstake-txid', operation: 'unstake' }],
            }),
        });

        const toggle = screen.getByTestId(`${CARD}/toggle`);
        expect(toggle).toHaveTextContent(messages.TR_STAKE_UNSTAKING.defaultMessage);
        expect(within(toggle).queryByText(/ADA/)).not.toBeInTheDocument();
        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMING.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/refund-step`)).toHaveTextContent(
            messages.TR_EARN_RECEIVE_DEPOSIT_IN_ACCOUNT.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/refund-step`)).toHaveTextContent(
            messages.TR_EARN_INSTANTLY.defaultMessage,
        );
    });

    it.each(['stake', 'claim', 'vote'] as const)(
        'renders nothing while a %s confirms',
        operation => {
            renderCard({
                position: mockStakedPosition(adaProduct.id, HUNDRED_ADA, {
                    lockup: 'liquid',
                    pendingTransactions: [{ txid: `${operation}-txid`, operation }],
                }),
            });

            expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
        },
    );

    it('renders nothing without a pending transaction', () => {
        renderCard({
            position: mockStakedPosition(adaProduct.id, HUNDRED_ADA, { lockup: 'liquid' }),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it('renders nothing off Cardano, where an unstake leaves over an exit period', () => {
        renderCard({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH, {
                pendingTransactions: [{ txid: 'unstake-txid', operation: 'unstake' }],
            }),
        });

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });
});
