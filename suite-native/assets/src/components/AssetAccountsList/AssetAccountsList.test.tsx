import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { TokenMetadataProvider } from '@suite-common/token';
import { type TokenAddress, toTokenAddress } from '@suite-common/tokens';
import { mockGetSupportedNetworks } from '@suite-common/wallet-config/mocks';
import { initialWalletSettingsState } from '@suite-common/wallet-core';
import { type Account, type CurrentRate, type Timestamp } from '@suite-common/wallet-types';
import {
    mockAccountToken,
    mockEthereumStakingAccount,
    mockWalletAccount,
} from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { AssetAccountsList } from './AssetAccountsList';

const DEVICE_STATE = 'wallet@device:0';
const ETH = asNetworkSymbol('eth');
const BTC = asNetworkSymbol('btc');
const USDC_CONTRACT = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');

const usdcToken = mockAccountToken({
    contract: USDC_CONTRACT,
    symbol: 'USDC',
    decimals: 6,
    balance: '42.5',
});

const ethStakedAccount = mockEthereumStakingAccount('active', {
    deviceState: DEVICE_STATE,
    descriptor: asAccountDescriptor('ethstaked'),
    index: 0,
    tokens: [usdcToken],
});

const ethZeroBalanceAccount = mockWalletAccount({
    symbol: ETH,
    deviceState: DEVICE_STATE,
    descriptor: asAccountDescriptor('ethzero'),
    index: 1,
    balance: '0',
    availableBalance: '0',
    formattedBalance: '0',
    tokens: [],
});

const ethTokenOnlyAccount = mockWalletAccount({
    symbol: ETH,
    deviceState: DEVICE_STATE,
    descriptor: asAccountDescriptor('ethtokenonly'),
    index: 2,
    balance: '0',
    availableBalance: '0',
    formattedBalance: '0',
    tokens: [
        mockAccountToken({ contract: USDC_CONTRACT, symbol: 'USDC', decimals: 6, balance: '10' }),
    ],
});

const btcAccount = mockWalletAccount({
    symbol: BTC,
    deviceState: DEVICE_STATE,
    descriptor: asAccountDescriptor('btc0'),
    index: 0,
    availableBalance: '100000000',
    formattedBalance: '1',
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

const selectedDevice = mockSuiteDevice({
    id: 'device-1',
    connected: true,
    available: true,
    remember: true,
    state: { staticSessionId: DEVICE_STATE },
});

const createRate = (symbol: NetworkSymbol, rate: number): CurrentRate => ({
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

jest.mock('@suite-native/navigation', () => ({
    ...jest.requireActual('@suite-native/navigation'),
    useIsBottomInsetApplicable: () => false,
}));

type RenderListParams = {
    networkSymbol?: NetworkSymbol;
    contractAddress?: TokenAddress;
    isSendFlow?: boolean;
    accounts?: Account[];
};

const renderAssetAccountsList = ({
    networkSymbol = ETH,
    contractAddress,
    isSendFlow = false,
    accounts = [ethStakedAccount, ethZeroBalanceAccount, btcAccount],
}: RenderListParams = {}) =>
    renderWithStoreProvider(
        <TokenMetadataProvider
            sources={[
                {
                    networkSymbol: ETH,
                    tokens: [{ ...usdcToken, contract: USDC_CONTRACT }],
                },
            ]}
        >
            <AssetAccountsList
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                isSendFlow={isSendFlow}
                onSelectAccount={jest.fn()}
            />
        </TokenMetadataProvider>,
        {
            preloadedState: {
                networks: mockNetworksState(mockGetSupportedNetworks()),
                device: {
                    devices: [selectedDevice],
                    buttonRequestsByPath: {},
                    selectedDevice,
                },
                earn: {
                    staking: mockStakingState({
                        descriptors: [mockStakingProductDescriptor()],
                        positions: { [ethStakedAccount.key]: [activeStake] },
                    }),
                },
                wallet: {
                    accounts,
                    settings: {
                        ...initialWalletSettingsState,
                        localCurrency: 'usd',
                        enabledNetworks: [BTC, ETH],
                    },
                    fiat: {
                        current: {
                            [getFiatRateKey(ETH, 'usd')]: createRate(ETH, 2000),
                            [getFiatRateKey(ETH, 'usd', USDC_CONTRACT)]: createRate(ETH, 1),
                        },
                    },
                },
                suiteSyncData: { wallets: {} },
                tokenDefinitions: {},
            },
        },
    );

describe('AssetAccountsList', () => {
    it('excludes staking and zero-balance accounts when sending a native token', async () => {
        const { getByText, queryByText } = await renderAssetAccountsList({
            networkSymbol: ETH,
            isSendFlow: true,
        });

        // Only ethStakedAccount has spendable native ETH, shown without the 2.05 ETH staked amount.
        expect(getByText('1.50 ETH')).toBeOnTheScreen();
        expect(getByText(/3,000/)).toBeOnTheScreen();
        expect(queryByText('3.55 ETH')).not.toBeOnTheScreen();
        expect(queryByText('0 ETH')).not.toBeOnTheScreen();
        expect(queryByText('1 BTC')).not.toBeOnTheScreen();
    });

    it('includes staking for native tokens outside the send flow', async () => {
        const { getByText, queryByText } = await renderAssetAccountsList({
            networkSymbol: ETH,
            isSendFlow: false,
        });

        expect(getByText('3.55 ETH')).toBeOnTheScreen();
        expect(getByText('0 ETH')).toBeOnTheScreen();
        expect(queryByText('1 BTC')).not.toBeOnTheScreen();
    });

    it('filters to token holders when sending a token, even with zero native balance', async () => {
        const { getByText, queryByText } = await renderAssetAccountsList({
            networkSymbol: ETH,
            contractAddress: USDC_CONTRACT,
            isSendFlow: true,
            accounts: [ethStakedAccount, ethZeroBalanceAccount, ethTokenOnlyAccount, btcAccount],
        });

        expect(getByText('42.50 USDC')).toBeOnTheScreen();
        expect(getByText('10.00 USDC')).toBeOnTheScreen();
        expect(queryByText('0 USDC')).not.toBeOnTheScreen();
    });

    it('shows all accounts on the network for a token outside the send flow', async () => {
        const { getByText } = await renderAssetAccountsList({
            networkSymbol: ETH,
            contractAddress: USDC_CONTRACT,
            isSendFlow: false,
        });

        expect(getByText('42.50 USDC')).toBeOnTheScreen();
        expect(getByText('0 USDC')).toBeOnTheScreen();
    });
});
