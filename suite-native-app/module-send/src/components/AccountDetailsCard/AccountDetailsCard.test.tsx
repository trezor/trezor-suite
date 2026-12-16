import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { toTokenAddress } from '@suite-common/tokens';
import { mockStakeRootState } from '@suite-common/wallet-core/mocks';
import { type CurrentRate, type Timestamp } from '@suite-common/wallet-types';
import { mockAccountToken, mockEthereumStakingAccount } from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { getTranslation } from '@suite-native/intl';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';

import { AccountDetailsCard } from './AccountDetailsCard';

jest.mock('@suite-native/icons', () => ({
    ...jest.requireActual('@suite-native/icons'),
    Icon: () => null,
    TokenIcon: () => null,
}));

jest.mock('@suite-native/accounts', () => ({
    ...jest.requireActual('@suite-native/accounts'),
    AccountLabel: () => null,
}));

const contract = toTokenAddress('0x' + 'a'.repeat(40));
const account = mockEthereumStakingAccount('active', {
    formattedBalance: '1.500001',
    tokens: [mockAccountToken({ contract, symbol: 'USDC', decimals: 6, balance: '250.123456' })],
});
// The 2.05 ETH of the active scenario, as a position.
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

const createRate = (rate: number): CurrentRate => ({
    ticker: { symbol: account.symbol },
    lastTickerTimestamp: 1700000000000 as Timestamp,
    lastSuccessfulFetchTimestamp: 1700000000000 as Timestamp,
    isLoading: false,
    error: null,
    rate,
    usdRate: rate,
});

const renderCard = (tokenContract?: typeof contract) =>
    renderWithStoreProvider(
        <AccountDetailsCard accountKey={account.key} tokenContract={tokenContract} />,
        {
            preloadedState: {
                device: mockStakeRootState({ accounts: [account] }).device,
                earn: {
                    staking: mockStakingState({
                        descriptors: [mockStakingProductDescriptor()],
                        positions: { [account.key]: [activeStake] },
                    }),
                },
                wallet: {
                    accounts: [account],
                    settings: { localCurrency: 'usd' },
                    fiat: {
                        current: {
                            [getFiatRateKey(account.symbol, 'usd')]: createRate(2000),
                            [getFiatRateKey(account.symbol, 'usd', contract)]: createRate(1),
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
                suiteSyncData: { wallets: {} },
            },
        },
    );

describe('AccountDetailsCard', () => {
    it('shows only the exact liquid native balance of an account with tokens and staking', async () => {
        const { getByText, queryByText, getByLabelText, getByTestId } = await renderCard();

        expect(getByText(/3,000/)).toBeOnTheScreen();
        expect(queryByText(/7,350/)).not.toBeOnTheScreen();
        expect(getByTestId('@accountList/item/native-balance')).toBeOnTheScreen();
        expect(getByText('1.500001 ETH')).toBeOnTheScreen();
        expect(
            getByLabelText(getTranslation('accountList.numberOfTokens', { numberOfTokens: 1 })),
        ).toBeOnTheScreen();
    });

    it('shows the exact token balance when a token contract is provided', async () => {
        const { getByText, queryByTestId } = await renderCard(contract);

        expect(getByText('250.123456 USDC')).toBeOnTheScreen();
        expect(queryByTestId('@accountList/item/native-balance')).not.toBeOnTheScreen();
    });
});
