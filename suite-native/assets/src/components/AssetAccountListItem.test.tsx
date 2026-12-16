import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { TokenMetadataProvider } from '@suite-common/token';
import { type TokenAddress, toTokenAddress } from '@suite-common/tokens';
import { mockStakeRootState } from '@suite-common/wallet-core/mocks';
import { type Account, type CurrentRate, type Timestamp } from '@suite-common/wallet-types';
import {
    mockAccountToken,
    mockEthereumStakingAccount,
    mockWalletAccount,
} from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { AssetAccountListItem } from './AssetAccountListItem';

const mockToken = mockAccountToken({ symbol: 'USDC', decimals: 6, balance: '23.910287' });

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

jest.mock('@suite-native/icons', () => ({
    Icon: () => null,
    TokenIcon: () => null,
}));

jest.mock('@suite-native/accounts', () => ({
    ...jest.requireActual('@suite-native/accounts'),
    AccountLabel: () => null,
}));

type RenderAssetAccountListItemParams = {
    account: Account;
    contractAddress?: TokenAddress;
    shouldExcludeStaking?: boolean;
    withActiveStake?: boolean;
};

const renderAssetAccountListItem = ({
    account,
    contractAddress,
    shouldExcludeStaking,
    withActiveStake = false,
}: RenderAssetAccountListItemParams) =>
    renderWithStoreProvider(
        <TokenMetadataProvider
            sources={[
                {
                    networkSymbol: account.symbol,
                    tokens: [{ ...mockToken, contract: toTokenAddress(mockToken.contract) }],
                },
            ]}
        >
            <AssetAccountListItem
                account={account}
                contractAddress={contractAddress}
                shouldExcludeStaking={shouldExcludeStaking}
                onPress={jest.fn()}
            />
        </TokenMetadataProvider>,
        {
            preloadedState: {
                device: mockStakeRootState({ accounts: [account] }).device,
                earn: {
                    staking: mockStakingState({
                        descriptors: [mockStakingProductDescriptor()],
                        positions: withActiveStake ? { [account.key]: [activeStake] } : {},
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
                            [getFiatRateKey(
                                account.symbol,
                                'usd',
                                toTokenAddress(mockToken.contract),
                            )]: createRate(account.symbol, 1),
                        },
                    },
                },
                tokenDefinitions: {},
            },
        },
    );

describe('AssetAccountListItem', () => {
    it('shows the balance of a token the account holds', async () => {
        const account = mockWalletAccount({ symbol: asNetworkSymbol('eth'), tokens: [mockToken] });

        const { getByText } = await renderAssetAccountListItem({
            account,
            contractAddress: toTokenAddress(mockToken.contract),
        });

        expect(getByText('23.91 USDC')).toBeOnTheScreen();
    });

    it('shows zero with the given symbol for a token the account does not hold', async () => {
        const account = mockWalletAccount({ symbol: asNetworkSymbol('eth'), tokens: [] });

        const { getByText } = await renderAssetAccountListItem({
            account,
            contractAddress: toTokenAddress(mockToken.contract),
        });

        expect(getByText('0 USDC')).toBeOnTheScreen();
    });

    it('shows the native token balance including staking by default and excluding tokens', async () => {
        const account = mockEthereumStakingAccount('active', { tokens: [mockToken] });

        const { getByText, queryByText } = await renderAssetAccountListItem({
            account,
            withActiveStake: true,
        });

        // 1.5 ETH liquid + 2.05 ETH staked = 3.55 ETH ($7,100), ignoring the 23.91 USDC token.
        expect(getByText('3.55 ETH')).toBeOnTheScreen();
        expect(getByText(/7,100/)).toBeOnTheScreen();
        expect(queryByText(/7,123/)).not.toBeOnTheScreen();
    });

    it('excludes staking from native token balance and fiat when requested', async () => {
        const account = mockEthereumStakingAccount('active', { tokens: [mockToken] });

        const { getByText, queryByText } = await renderAssetAccountListItem({
            account,
            shouldExcludeStaking: true,
            withActiveStake: true,
        });

        // Liquid native balance only: 1.5 ETH ($3,000), excluding 2.05 ETH staked and USDC token.
        expect(getByText('1.50 ETH')).toBeOnTheScreen();
        expect(getByText(/3,000/)).toBeOnTheScreen();
        expect(queryByText('3.55 ETH')).not.toBeOnTheScreen();
        expect(queryByText(/7,100/)).not.toBeOnTheScreen();
    });

    it('keeps the reserve in the balance of a Ripple account', async () => {
        const account = mockWalletAccount({
            symbol: asNetworkSymbol('xrp'),
            balance: '3110000',
            availableBalance: '1910000',
            formattedBalance: '3.11',
        });

        const { getByText } = await renderAssetAccountListItem({ account });

        expect(getByText('3.11 XRP')).toBeOnTheScreen();
    });
});
