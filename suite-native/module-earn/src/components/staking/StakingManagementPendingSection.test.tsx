import { deviceInitialState } from '@suite-common/device';
import {
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingState,
} from '@suite-common/earn-staking/mocks';
import {
    mockStakingPosition,
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getTranslation } from '@suite-native/intl';
import { renderWithStoreProvider, screen } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { StakingManagementPendingSection } from './StakingManagementPendingSection';

const NOW_MS = 1_700_000_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const product = mockStakingProductDescriptor();

describe('StakingManagementPendingSection', () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: NOW_MS });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('counts the days left from the unstake of the account', async () => {
        await renderWithStoreProvider(
            <StakingManagementPendingSection accountKey={account.key} />,
            {
                services: {
                    staking: mockStakingServices(),
                    queryClient: mockStakingQueryClient({
                        productInfo: {
                            [product.id]: mockStakingProductInfo({ exitPeriodDays: 5 }),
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
                            positions: {
                                [account.key]: [
                                    mockStakingPosition({
                                        unlocks: mockStakingPosition().unlocks.map(unlock => ({
                                            ...unlock,
                                            availableAt: NOW_MS + DAY_MS,
                                        })),
                                    }),
                                ],
                            },
                        }),
                    },
                },
            },
        );

        expect(
            screen.getByText(
                getTranslation('earn.stakingManagementScreen.unstakingItem.label', { days: 1 }),
            ),
        ).toBeOnTheScreen();
    });
});
