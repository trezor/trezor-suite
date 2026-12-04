import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type EthereumInstantFill,
    type StakingPosition,
    type StakingProductDescriptor,
    type StakingProductInfo,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingProductInfo } from '@suite-common/earn-staking-common/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { EthereumInstantStakeBanner } from './EthereumInstantStakeBanner';
import { useAnnouncedInstantFill } from './useAnnouncedInstantFill';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import {
    ETH,
    SOL,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    solProduct,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

// The hook tells which fill is news; the page only hands the banner the fill and the days.
jest.mock('./useAnnouncedInstantFill', () => ({ useAnnouncedInstantFill: jest.fn() }));
jest.mock('./InstantStakeBanner', () => ({
    InstantStakeBanner: ({
        daysToAddToPool,
        daysToUnstake,
    }: {
        daysToAddToPool: number | null;
        daysToUnstake: number | null;
    }) => (
        <div data-testid="@test/instant-stake-banner">{`${daysToAddToPool}/${daysToUnstake}`}</div>
    ),
}));

const BANNER = '@test/instant-stake-banner';

const stakeFill: EthereumInstantFill = {
    txid: '0xstake',
    operation: 'stake',
    amount: stakingAmountSchema.parse('1'),
};

const announce = (fill: EthereumInstantFill | null) =>
    jest.mocked(useAnnouncedInstantFill).mockReturnValue({ fill, dismiss: jest.fn() });
const DAY_MS = 24 * 60 * 60 * 1000;
const ONE_ETH = '1000000000000000000';

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });
const solAccount = mockAccount({ symbol: SOL, descriptor: 'SOL' });

type RenderParams = {
    account: Account;
    descriptor: StakingProductDescriptor;
    position: StakingPosition;
    productInfo: StakingProductInfo;
};

const renderBanner = ({ account, descriptor, position, productInfo }: RenderParams) => {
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
            <EthereumInstantStakeBanner />
        </StakingPositionDetailProvider>,
        { queryClient: mockStakingQueryClient({ productInfo: { [descriptor.id]: productInfo } }) },
    );
};

const periodsInfo = mockStakingProductInfo({ entryPeriodDays: 4, exitPeriodDays: 6 });

describe('EthereumInstantStakeBanner', () => {
    beforeEach(() => {
        announce(stakeFill);
    });

    it('renders nothing without a fill to tell', () => {
        announce(null);

        renderBanner({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH),
            productInfo: periodsInfo,
        });

        expect(screen.queryByTestId(BANNER)).not.toBeInTheDocument();
    });

    it('falls back to the product periods without a dated activation or unlock', () => {
        renderBanner({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH),
            productInfo: periodsInfo,
        });

        expect(screen.getByTestId(BANNER)).toHaveTextContent('4/6');
    });

    it('counts down to a dated unlock', () => {
        renderBanner({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH, {
                unlocks: [{ amount: amount(ONE_ETH), availableAt: Date.now() + 2 * DAY_MS }],
            }),
            productInfo: periodsInfo,
        });

        expect(screen.getByTestId(BANNER)).toHaveTextContent('4/2');
    });

    it('renders nothing off Ethereum', () => {
        renderBanner({
            account: solAccount,
            descriptor: solProduct,
            position: mockStakedPosition(solProduct.id, '3000000000'),
            productInfo: periodsInfo,
        });

        expect(screen.queryByTestId(BANNER)).not.toBeInTheDocument();
    });
});
