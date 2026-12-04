import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingProductDescriptor,
} from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { asNetworkSymbol } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailContextMessage } from './StakingPositionDetailContextMessage';
import { StakingPositionDetailLegalMessage } from './StakingPositionDetailLegalMessage';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ADA,
    TRX,
    adaProduct,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    products,
    solProduct,
    trxProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

// The message itself is the message system's concern; the page only names the context.
jest.mock('@suite/message-system', () => ({
    ContextMessage: ({ context }: { context: string }) => (
        <div data-testid="@test/context-message">{context}</div>
    ),
}));

const CONTEXT_MESSAGE = '@test/context-message';

const THOD = asNetworkSymbol('thod');
const DSOL = asNetworkSymbol('dsol');

// The mock takes the network type of the symbol, which is all the context depends on.
const thodProduct = mockStakingProductDescriptor({ networkSymbol: THOD });
const dsolProduct = mockStakingProductDescriptor({ networkSymbol: DSOL });

type RenderParams = {
    account: Account;
    descriptor: StakingProductDescriptor;
    position?: StakingPosition;
    children: React.ReactNode;
};

const renderMessage = ({ account, descriptor, position, children }: RenderParams) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        descriptors: products.includes(descriptor) ? products : [...products, descriptor],
        positions: { [account.key]: position === undefined ? [] : [position] },
    });
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });

    return renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            {children}
        </StakingPositionDetailProvider>,
        { queryClient: mockStakingQueryClient() },
    );
};

describe('StakingPositionDetailContextMessage', () => {
    it.each([
        ['eth', ethProduct, 'accounts.eth.staking'],
        ['thod', thodProduct, 'accounts.eth.staking'],
        ['sol', solProduct, 'accounts.sol.staking'],
        ['dsol', dsolProduct, 'accounts.sol.staking'],
        ['ada', adaProduct, 'accounts.ada.staking'],
        ['trx', trxProduct, 'accounts.trx.staking'],
    ])('shows the staking messages of the mainnet for %s', (_symbol, descriptor, context) => {
        renderMessage({
            account: mockAccount({
                symbol: descriptor.networkSymbol,
                descriptor: descriptor.networkSymbol,
            }),
            descriptor,
            children: <StakingPositionDetailContextMessage />,
        });

        expect(screen.getByTestId(CONTEXT_MESSAGE)).toHaveTextContent(context);
    });
});

describe('StakingPositionDetailLegalMessage', () => {
    it('shows the legal notice of the gateway with the offer of a first stake', () => {
        renderMessage({
            account: mockAccount({ symbol: ADA, descriptor: 'ADA' }),
            descriptor: adaProduct,
            children: <StakingPositionDetailLegalMessage />,
        });

        expect(screen.getByTestId(CONTEXT_MESSAGE)).toHaveTextContent('legal.gateway');
    });

    it('leaves the notice off a position', () => {
        renderMessage({
            account: mockAccount({ symbol: TRX, descriptor: 'TRX' }),
            descriptor: trxProduct,
            position: mockStakedPosition(trxProduct.id, '100000000'),
            children: <StakingPositionDetailLegalMessage />,
        });

        expect(screen.queryByTestId(CONTEXT_MESSAGE)).not.toBeInTheDocument();
    });
});
