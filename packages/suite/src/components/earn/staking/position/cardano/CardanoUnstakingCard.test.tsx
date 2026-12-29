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
    adaProduct,
    createEarnStakingTableState,
    mockAccount,
    mockStakedPosition,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

const CARD = '@earn/staking-position/cardano-unstaking-card';

const HUNDRED_ADA = '100000000';

const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA' });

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
        expect(toggle).toHaveTextContent(messages.TR_EARN_STAKING_UNSTAKING.defaultMessage);
        expect(within(toggle).queryByText(/ADA/)).not.toBeInTheDocument();
        expect(screen.getByTestId(`${CARD}/transaction-step`)).toHaveTextContent(
            messages.TR_TX_CONFIRMING.defaultMessage,
        );
        expect(screen.getByTestId(`${CARD}/refund-step`)).toHaveTextContent(
            messages.TR_EARN_STAKING_ADA_DEPOSIT_REFUNDED_INSTANTLY.defaultMessage,
        );
    });
});
