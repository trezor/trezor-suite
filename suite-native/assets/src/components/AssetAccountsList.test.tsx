import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingPosition } from '@suite-common/earn-staking-common/mocks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { mockStakeRootState } from '@suite-common/wallet-core/mocks';
import { mockEthereumStakingAccount } from '@suite-common/wallet-types/mocks';
import { renderWithStoreProvider, screen } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { AssetAccountsList } from './AssetAccountsList';

jest.mock('@suite-native/icons', () => ({
    ...jest.requireActual('@suite-native/icons'),
    Icon: () => null,
    TokenIcon: () => null,
}));

jest.mock('@suite-native/accounts', () => ({
    ...jest.requireActual('@suite-native/accounts'),
    AccountLabel: () => null,
}));

// 1.5 ETH liquid and 2.05 ETH staked.
const stakingAccount = mockEthereumStakingAccount('active');
const emptyAccount = mockEthereumStakingAccount('none', {
    balance: '0',
    availableBalance: '0',
    formattedBalance: '0',
});
const accounts = [stakingAccount, emptyAccount];

const renderList = (isSendFlow: boolean) =>
    renderWithStoreProvider(
        <AssetAccountsList
            networkSymbol={asNetworkSymbol('eth')}
            onSelectAccount={jest.fn()}
            isSendFlow={isSendFlow}
        />,
        {
            preloadedState: {
                device: mockStakeRootState({ accounts }).device,
                earn: {
                    staking: mockStakingState({
                        positions: {
                            [stakingAccount.key]: [
                                mockStakingPosition({
                                    balances: {
                                        staked: stakingAmountSchema.parse('2050000000000000000'),
                                        pending: stakingAmountSchema.parse('0'),
                                        unstaking: stakingAmountSchema.parse('0'),
                                        withdrawable: stakingAmountSchema.parse('0'),
                                        rewards: stakingAmountSchema.parse('0'),
                                    },
                                    unlocks: [],
                                }),
                            ],
                        },
                    }),
                },
                wallet: { accounts },
                suiteSyncData: { wallets: {} },
                networks: mockNetworksState([stakingAccount.symbol]),
                tokenDefinitions: {},
            },
        },
    );

describe('AssetAccountsList', () => {
    // FlashList keeps laying out after the test unless the list is unmounted.
    afterEach(async () => {
        await screen.unmount();
    });

    it('shows every account with its staked amount outside the send flow', async () => {
        const { getByText } = await renderList(false);

        expect(getByText('3.55 ETH')).toBeOnTheScreen();
        expect(getByText('0 ETH')).toBeOnTheScreen();
    });

    it('shows only accounts able to send, without the staked amount, in the send flow', async () => {
        const { getByText, queryByText } = await renderList(true);

        expect(getByText('1.50 ETH')).toBeOnTheScreen();
        expect(queryByText('0 ETH')).not.toBeOnTheScreen();
    });
});
