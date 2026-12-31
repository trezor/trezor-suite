import { deviceInitialState } from '@suite-common/device';
import {
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingState,
} from '@suite-common/earn-staking/mocks';
import { type StakingPosition, stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockNetworksServices, mockNetworksState } from '@suite-common/networks/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { getTranslation } from '@suite-native/intl';
import { renderWithStoreProvider, screen } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { StakingManagementStakedCard } from './StakingManagementStakedCard';
import { EarnPortfolioTrackerGuard } from '../earn/EarnPortfolioTrackerGuard';

const NOW_MS = 1_700_000_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const product = mockStakingProductDescriptor();

const activePosition = mockStakingPosition();
const queuedPosition = mockStakingPosition({
    status: 'activating',
    balances: {
        ...activePosition.balances,
        staked: stakingAmountSchema.parse('0'),
        pending: stakingAmountSchema.parse('1000000000000000000'),
    },
    activations: [
        {
            amount: stakingAmountSchema.parse('1000000000000000000'),
            startedAt: null,
            availableAt: null,
        },
    ],
});

const renderCard = (position: StakingPosition) =>
    renderWithStoreProvider(
        <EarnPortfolioTrackerGuard>
            <StakingManagementStakedCard accountKey={account.key} networkSymbol={account.symbol} />
        </EarnPortfolioTrackerGuard>,
        {
            services: {
                analytics: mockNativeAnalytics(),
                networks: mockNetworksServices(),
                staking: mockStakingServices(),
                queryClient: mockStakingQueryClient({
                    productInfo: {
                        [product.id]: mockStakingProductInfo({
                            rewardPeriodDays: null,
                            nextRewardAt: NOW_MS + 2 * DAY_MS,
                        }),
                    },
                }),
            },
            preloadedState: {
                device: deviceInitialState,
                messageSystem: messageSystemInitialState,
                networks: mockNetworksState([account.symbol]),
                wallet: { accounts: [account], fiat: { current: {}, lastWeek: {} } },
                earn: {
                    staking: mockStakingState({
                        platform: 'mobile',
                        positions: { [account.key]: [position] },
                    }),
                },
            },
        },
    );

const nextPayoutLabel = getTranslation('earn.stakingManagementScreen.nextRewardLabel', {
    value: 2,
});

describe('StakingManagementStakedCard', () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: NOW_MS });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('dates the next payout of a stake that already earns', async () => {
        await renderCard(activePosition);

        expect(screen.getByText(nextPayoutLabel)).toBeOnTheScreen();
    });

    it('dates no payout for a first stake that still waits for its activation', async () => {
        await renderCard(queuedPosition);

        expect(screen.queryByText(nextPayoutLabel)).toBeNull();
    });
});
