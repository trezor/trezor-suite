import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { toTokenAddress } from '@suite-common/tokens';
import { mockStakeRootState } from '@suite-common/wallet-core/mocks';
import { type Account, type CurrentRate, type Timestamp } from '@suite-common/wallet-types';
import {
    mockAccountToken,
    mockEthereumStakingAccount,
    mockWalletAccount,
} from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { Text } from '@suite-native/atoms';
import { fireEvent, renderWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { AccountsListNativeTokenItem } from './AccountsListNativeTokenItem';

const mockTokenIcon = jest.fn();

jest.mock('@suite-native/icons', () => ({
    ...jest.requireActual('@suite-native/icons'),
    Icon: () => null,
    TokenIcon: (props: object) => {
        mockTokenIcon(props);

        return null;
    },
}));

jest.mock('../AccountLabel', () => ({
    AccountLabel: () => <Text>Account Label</Text>,
}));

const contract = toTokenAddress('0x' + 'a'.repeat(40));
const ethAccount = mockEthereumStakingAccount('active', {
    tokens: [mockAccountToken({ contract, balance: '250' })],
});
const btcAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    formattedBalance: '0.5',
});

const activeStake = mockStakingPosition({
    balances: {
        staked: stakingAmountSchema.parse('2050000000000000000'),
        pending: stakingAmountSchema.parse('0'),
        unstaking: stakingAmountSchema.parse('0'),
        withdrawable: stakingAmountSchema.parse('0'),
        rewards: stakingAmountSchema.parse('0'),
    },
    unlocks: [],
});

const createRate = (symbol: Account['symbol'], rate: number): CurrentRate => ({
    ticker: { symbol },
    lastTickerTimestamp: 1700000000000 as Timestamp,
    lastSuccessfulFetchTimestamp: 1700000000000 as Timestamp,
    isLoading: false,
    error: null,
    rate,
    usdRate: rate,
});

type RenderNativeTokenItemParams = {
    account?: Account;
    onPress?: () => void;
    badges?: React.ReactNode;
};

const renderNativeTokenItem = ({
    account = ethAccount,
    onPress,
    badges,
}: RenderNativeTokenItemParams = {}) =>
    renderWithStoreProvider(
        <AccountsListNativeTokenItem account={account} onPress={onPress} badges={badges} />,
        {
            preloadedState: {
                device: mockStakeRootState({ accounts: [account] }).device,
                earn: {
                    staking: mockStakingState({
                        descriptors: [mockStakingProductDescriptor()],
                        positions: { [ethAccount.key]: [activeStake] },
                    }),
                },
                wallet: {
                    accounts: [account],
                    settings: { localCurrency: 'usd' },
                    fiat: {
                        current: {
                            [getFiatRateKey(account.symbol, 'usd')]: createRate(
                                account.symbol,
                                2000,
                            ),
                            [getFiatRateKey(account.symbol, 'usd', contract)]: createRate(
                                account.symbol,
                                1,
                            ),
                        },
                    },
                },
                tokenDefinitions: {
                    [account.symbol]: {
                        coin: {
                            data: [contract],
                            hide: [],
                            show: [],
                            error: false,
                            isLoading: false,
                        },
                    },
                },
            },
        },
    );

describe('AccountsListNativeTokenItem', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('shows only the liquid native balance and network display name for networks with tokens', async () => {
        const { getByText, queryByText, getByTestId } = await renderNativeTokenItem({
            badges: <Text>Custom Badge</Text>,
        });

        expect(getByText('Ethereum')).toBeOnTheScreen();
        expect(queryByText('Account Label')).not.toBeOnTheScreen();
        expect(getByText(/3,000/)).toBeOnTheScreen();
        expect(queryByText(/7,100/)).not.toBeOnTheScreen();
        expect(queryByText(/7,350/)).not.toBeOnTheScreen();
        expect(getByTestId('@accountList/item/native-balance')).toBeOnTheScreen();
        expect(getByText('Custom Badge')).toBeOnTheScreen();
        expect(mockTokenIcon).toHaveBeenCalledWith(
            expect.objectContaining({
                tokenSymbol: ethAccount.symbol,
                networkSymbol: ethAccount.symbol,
                showNetworkIcon: true,
            }),
        );
    });

    it('shows the account label for networks without tokens', async () => {
        const { getByText } = await renderNativeTokenItem({ account: btcAccount });

        expect(getByText('Account Label')).toBeOnTheScreen();
        expect(getByText('0.5 BTC')).toBeOnTheScreen();
    });

    it('invokes onPress when tapped', async () => {
        const onPress = jest.fn();
        const { getByTestId } = await renderNativeTokenItem({ onPress });

        await fireEvent.press(getByTestId('@accountList/item/title'));

        expect(onPress).toHaveBeenCalledTimes(1);
    });
});
