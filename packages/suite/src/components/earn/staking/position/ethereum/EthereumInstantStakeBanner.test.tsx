import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type EverstakeInstantFill,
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
    ZERO_BALANCES,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

type InstantStakeBannerProps = {
    daysToAddToPool: number | null;
    daysToUnstake: number | null;
};

// The hook tells which fill is news; the page only hands the banner the fill and the days.
jest.mock('./useAnnouncedInstantFill', () => ({ useAnnouncedInstantFill: jest.fn() }));
jest.mock('./InstantStakeBanner', () => ({
    InstantStakeBanner: ({ daysToAddToPool, daysToUnstake }: InstantStakeBannerProps) => (
        <div data-testid="@test/instant-stake-banner">{`${daysToAddToPool}/${daysToUnstake}`}</div>
    ),
}));

const BANNER = '@test/instant-stake-banner';

const stakeFill: EverstakeInstantFill = {
    txid: '0xstake',
    operation: 'stake',
    amount: stakingAmountSchema.parse('1'),
};

const announce = (fill: EverstakeInstantFill | null) =>
    jest.mocked(useAnnouncedInstantFill).mockReturnValue({ fill, dismiss: jest.fn() });
const ONE_ETH = '1000000000000000000';

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });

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

    it('falls back to the product periods without a dated activation or unlock', () => {
        renderBanner({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH, {
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount(ONE_ETH),
                    pending: amount(ONE_ETH),
                    unstaking: amount('1'),
                },
            }),
            productInfo: periodsInfo,
        });

        expect(screen.getByTestId(BANNER)).toHaveTextContent('4/6');
    });

    it('tells no days once nothing is left to activate or pay out', () => {
        renderBanner({
            account: ethAccount,
            descriptor: ethProduct,
            position: mockStakedPosition(ethProduct.id, ONE_ETH),
            productInfo: periodsInfo,
        });

        expect(screen.getByTestId(BANNER)).toHaveTextContent('null/null');
    });
});
