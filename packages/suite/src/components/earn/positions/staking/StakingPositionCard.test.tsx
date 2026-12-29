import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import { initialMetadataState } from '@suite/metadata';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPositionTarget,
    type StakingProviderId,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionCard } from './StakingPositionCard';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ETH,
    SOL,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    products,
    solProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

global.ResizeObserver = class MockedResizeObserver {
    observe = jest.fn();
    unobserve = jest.fn();
    disconnect = jest.fn();
};

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });
const position = mockStakedPosition(ethProduct.id, '2000000000000000000');

const renderCard = (rate?: number) => {
    const preloadedState = {
        ...createEarnStakingTableState({
            accounts: [ethAccount],
            positions: { [ethAccount.key]: [position] },
        }),
        metadata: initialMetadataState,
    };
    const { services } = createTestCompositionRoot<void, MockSuiteState>({ preloadedState });

    renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionCard
            position={position}
            descriptor={ethProduct}
            accountKey={ethAccount.key}
        />,
        {
            queryClient: mockStakingQueryClient({
                productInfo:
                    rate === undefined ? {} : { [ethProduct.id]: mockStakingProductInfo({ rate }) },
            }),
        },
    );
};

const ONE_SOL = '1000000000';

const solAccount = mockAccount({ symbol: SOL, descriptor: 'SOL' });

const solExternalProduct = mockStakingProductDescriptor({
    networkSymbol: SOL,
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    rewardsKind: 'expected',
    operations: [],
    options: [],
    consentKey: null,
    isCountedInAccountTotals: false,
});

const solTarget = (address: string, providerId: StakingProviderId): StakingPositionTarget => ({
    address,
    providerId,
    amount: amount(ONE_SOL),
});

const solPosition = mockStakedPosition(solProduct.id, ONE_SOL, {
    targets: [solTarget('EverstakeVoteAccount', solProduct.providerId)],
});
const solExternalPosition = mockStakedPosition(solExternalProduct.id, ONE_SOL, {
    targets: [solTarget('ExternalVoteAccount', solExternalProduct.providerId)],
});

// One account staked both with the offered provider and with a validator outside of Suite.
const renderExternalCard = () => {
    const preloadedState = {
        ...createEarnStakingTableState({
            accounts: [solAccount],
            descriptors: [...products, solExternalProduct],
            positions: { [solAccount.key]: [solPosition, solExternalPosition] },
        }),
        metadata: initialMetadataState,
    };
    const { services } = createTestCompositionRoot<void, MockSuiteState>({ preloadedState });

    renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionCard
            position={solExternalPosition}
            descriptor={solExternalProduct}
            accountKey={solAccount.key}
        />,
        {
            queryClient: mockStakingQueryClient({
                productInfo: {
                    [solProduct.id]: mockStakingProductInfo({ rate: 7.1, targets: [] }),
                    [solExternalProduct.id]: mockStakingProductInfo({ rate: null, targets: [] }),
                },
            }),
        },
    );
};

describe('StakingPositionCard', () => {
    it('shows no rate badge while the rate is loading', () => {
        renderCard();

        expect(screen.queryByText(/APY/)).not.toBeInTheDocument();
        expect(
            screen.queryByText(messages.TR_EARN_APY_NOT_AVAILABLE.defaultMessage),
        ).not.toBeInTheDocument();
    });

    it('shows the rate once it has loaded', () => {
        renderCard(3.4);

        expect(screen.getByText(/APY/)).toBeInTheDocument();
    });

    it('describes the position of its own product, not another one the account holds', () => {
        renderExternalCard();

        expect(
            screen.getByText(messages.TR_EARN_STAKING_ADA_EXTERNAL_POOL.defaultMessage),
        ).toBeInTheDocument();
        expect(screen.queryByText(/7\.1/)).not.toBeInTheDocument();
    });
});
