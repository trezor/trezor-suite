import { combineReducers } from '@reduxjs/toolkit';

import type { DeviceRootState } from '@suite-common/device';
import {
    type StakingDep,
    type StakingRootState,
    createStakingCompositionRoot,
    selectStakingPosition,
    stakingReducer,
    syncAllStakingPositionsThunk,
} from '@suite-common/earn-staking';
import { mockStakingDeviceAccess, mockStakingQueryClient } from '@suite-common/earn-staking/mocks';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- this test runs the real Lido product beside the real core, as the app wires them, which only the app package may import together
import {
    createStakingProductsCompositionRoot,
    stakingProviders,
} from '@suite-common/earn-staking-products';
import type { NetworksRootState } from '@suite-common/networks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { type QueryClientDep, commonQueryKeys } from '@suite-common/react-query';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type AccountsRootState,
    type TransactionsRootState,
    type WalletSettingsRootState,
    initialWalletSettingsState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import type { Account } from '@suite-common/wallet-types';
import { mockEthereumStakingAccount } from '@suite-common/wallet-types/mocks';
import { mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbols } from '@trezor/network-module-types';

type State = StakingRootState &
    AccountsRootState &
    TransactionsRootState &
    WalletSettingsRootState &
    DeviceRootState &
    NetworksRootState;

type Deps = { services: StakingDep & QueryClientDep };

const WSTETH_CONTRACT = '0x7f39c581f595b53c5cb19bd0b3f8da6c935e2ca0';

const account: Account = {
    ...mockEthereumStakingAccount('none'),
    tokens: [
        {
            standard: 'ERC20',
            contract: WSTETH_CONTRACT,
            symbol: 'wstETH',
            name: 'Wrapped liquid staked Ether 2.0',
            decimals: 18,
            balance: '2',
        },
    ],
};

const selectedDevice = mockSuiteDevice({
    connected: true,
    state: { staticSessionId: account.deviceState },
});

// The app registers Lido next to the other products at startup and reads its position in two
// passes: from the account at once, and with the withdrawal queue once that is read.
it('registers the Lido product and syncs its position with the withdrawal queue', async () => {
    const queryClient = mockStakingQueryClient();
    const fetchWithdrawalBalances = mock(() =>
        Promise.resolve({ unstaking: '5', withdrawable: '7' }),
    );
    const adapters = createStakingProductsCompositionRoot({
        queryClient,
        lido: {
            getTrezorBlockchain: mockNotExpected('getTrezorBlockchain'),
            fetch: mockNotExpected('fetch'),
            fetchWithdrawalBalances,
        },
    });
    const lido = adapters.find(({ descriptor }) => descriptor.providerId === 'lido');

    if (lido === undefined) throw new Error('The Lido product is not registered');

    queryClient.setQueryData(commonQueryKeys.stakingProductInfo(lido.descriptor.id), {
        rate: 2.9,
        entryPeriodDays: 0,
        exitPeriodDays: 5,
        rewardPeriodDays: 1,
        nextRewardAt: null,
        liquidTokenValue: '1250000000000000000',
        targets: [],
    });

    const { services } = createTestCompositionRoot<Deps, State>({
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({
                accounts: (state: Account[] = [account]) => state,
                transactions: (state = transactionsInitialState) => state,
                settings: (state = initialWalletSettingsState) => state,
            }),
            device: (
                state = { devices: [selectedDevice], selectedDevice, buttonRequestsByPath: {} },
            ) => state,
            networks: (state = mockNetworksState(asNetworkSymbols(['eth']))) => state,
        },
        services: store => ({
            queryClient,
            staking: createStakingCompositionRoot({
                platform: 'desktop',
                adapters,
                providers: stakingProviders,
                deviceAccess: mockStakingDeviceAccess(),
                dispatch: store.dispatch,
            }),
        }),
    });

    services.staking.loadStakingProducts();
    await services.store.dispatch(syncAllStakingPositionsThunk());

    const position = selectStakingPosition(
        services.store.getState(),
        account.key,
        lido.descriptor.id,
    );

    expect(fetchWithdrawalBalances).toHaveBeenCalledTimes(1);
    expect(position).toMatchObject({
        status: 'active',
        balances: {
            staked: '2500000000000000000',
            pending: '0',
            unstaking: '5',
            withdrawable: '7',
            rewards: '0',
        },
        details: {
            kind: 'liquid-token',
            contract: WSTETH_CONTRACT,
            balance: '2000000000000000000',
        },
    });
});
