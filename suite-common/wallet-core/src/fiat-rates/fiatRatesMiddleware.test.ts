import { combineReducers } from '@reduxjs/toolkit';

import { fetchCurrentFiatRates, fetchLastWeekFiatRates } from '@suite-common/fiat-services';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type TokenDefinitionsRootState } from '@suite-common/token-definitions';
import { toTokenAddress } from '@suite-common/tokens';
import {
    type Account,
    type CurrentFiatRatesResult,
    type FiatRatesResult,
    asTimestamp,
} from '@suite-common/wallet-types';
import {
    mockWalletAccount,
    networkSpecificDefaultEthereum,
} from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { toGetter } from '@trezor/dependency-injection';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import {
    type FiatRatesCoordinatorDep,
    createFiatRatesCoordinator,
} from './createFiatRatesCoordinator';
import { type FiatRatesMiddlewareDeps, prepareFiatRatesMiddleware } from './fiatRatesMiddleware';
import { fiatRatesInitialState, prepareFiatRatesReducer } from './fiatRatesReducer';
import { selectTickersToBeUpdated } from './fiatRatesSelectors';
import { updateFiatRatesThunk } from './fiatRatesThunks';
import { type FiatRatesRootState, type FiatRatesState } from './fiatRatesTypes';
import { mockSetAccountAddMetadata } from '../../mocks';
import { accountsActions } from '../accounts/accountsActions';
import { type AccountsRootState, prepareAccountsReducer } from '../accounts/accountsReducer';
import { type BlockchainRootState, blockchainInitialState } from '../blockchain/blockchainReducer';
import {
    type WalletSettingsRootState,
    initialWalletSettingsState,
    prepareWalletSettingsReducer,
} from '../settings/walletSettingsReducer';

jest.mock('@suite-common/fiat-services', () => ({
    fetchCurrentFiatRates: jest.fn(),
    fetchLastWeekFiatRates: jest.fn(),
}));

const ETH_SYMBOL = asNetworkSymbol('eth');
const USDT_CONTRACT = toTokenAddress('0xdac17f958d2ee523a2206206994597c13d831ec7');
const ZERO_BALANCE_CONTRACT = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
const UNKNOWN_CONTRACT = toTokenAddress('0x128cc466b61f542da60c70e3aa11c10e19b84edb');

const accountsReducer = prepareAccountsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    actions: { setAccountAddMetadata: mockSetAccountAddMetadata() },
    reducers: { storageLoadAccounts: mockReducer() },
});

const fiatRatesReducer = prepareFiatRatesReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadHistoricRates: mockReducer() },
});

const walletSettingsReducer = prepareWalletSettingsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadWalletSettings: mockReducer() },
});

type TestState = AccountsRootState &
    BlockchainRootState &
    FiatRatesRootState &
    TokenDefinitionsRootState &
    WalletSettingsRootState;

type InitStoreParams = {
    accounts?: Account[];
    fiat?: FiatRatesState;
};

const initStore = ({ accounts = [], fiat = fiatRatesInitialState }: InitStoreParams = {}) => {
    const tokenDefinitions: TokenDefinitionsRootState['tokenDefinitions'] = {
        eth: {
            coin: {
                data: [USDT_CONTRACT, ZERO_BALANCE_CONTRACT],
                error: false,
                isLoading: false,
            },
        },
    };

    let getExtra: () => FiatRatesMiddlewareDeps = () => {
        throw new Error('Services are not composed yet');
    };

    return createTestCompositionRoot<WithServices<FiatRatesCoordinatorDep>, TestState>({
        services: ({ dispatch, getState }) => {
            const fiatRatesCoordinator = createFiatRatesCoordinator({
                defaultRateTypes: ['current', 'lastWeek'],
                getTickersToBeUpdated: toGetter(getState, selectTickersToBeUpdated),
                updateFiatRates: params => dispatch(updateFiatRatesThunk(params)).unwrap(),
            });
            getExtra = () => ({ services: { fiatRatesCoordinator } });

            return { fiatRatesCoordinator };
        },
        middleware: [prepareFiatRatesMiddleware(() => getExtra())],
        reducer: {
            wallet: combineReducers({
                accounts: accountsReducer,
                blockchain: (state = blockchainInitialState) => state,
                fiat: fiatRatesReducer,
                settings: walletSettingsReducer,
            }),
            tokenDefinitions: (state = tokenDefinitions) => state,
        },
        preloadedState: {
            wallet: {
                accounts,
                blockchain: blockchainInitialState,
                fiat,
                settings: initialWalletSettingsState,
            },
            tokenDefinitions,
        },
    }).services.store;
};

const createEthAccount = (descriptor: string) =>
    mockWalletAccount(
        {
            symbol: ETH_SYMBOL,
            descriptor: asAccountDescriptor(descriptor),
        },
        networkSpecificDefaultEthereum,
    );

const waitForThunks = () => new Promise(resolve => setTimeout(resolve, 0));

describe('prepareFiatRatesMiddleware', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(fetchCurrentFiatRates).mockResolvedValue({
            rate: 3000,
            usdRate: 3000,
            lastTickerTimestamp: asTimestamp(1700000000),
        } satisfies CurrentFiatRatesResult);
        jest.mocked(fetchLastWeekFiatRates).mockResolvedValue({
            rate: 2900,
            lastTickerTimestamp: asTimestamp(1699400000),
        } satisfies FiatRatesResult);
    });

    it('fetches each eligible ticker once on createAccount and skips zero-balance and unknown tokens', async () => {
        const store = initStore();
        const account = createEthAccount('eth1');
        const tokens = [
            {
                contract: USDT_CONTRACT,
                type: 'ERC20',
                name: 'Tether',
                symbol: 'USDT',
                decimals: 6,
                balance: '1000000',
            },
            {
                contract: ZERO_BALANCE_CONTRACT,
                type: 'ERC20',
                name: 'USD Coin',
                symbol: 'USDC',
                decimals: 6,
                balance: '0',
            },
            {
                contract: UNKNOWN_CONTRACT,
                type: 'ERC20',
                name: 'Unknown',
                symbol: 'UNK',
                decimals: 18,
                balance: '500000',
            },
        ];

        store.dispatch(
            accountsActions.createAccount(
                {
                    ...account,
                    accountInfo: {
                        descriptor: account.descriptor,
                        balance: '100',
                        availableBalance: '100',
                        empty: false,
                        history: { total: 1, unconfirmed: 0 },
                        tokens,
                    },
                },
                [ETH_SYMBOL],
            ),
        );
        await waitForThunks();

        const requestedTickers = jest
            .mocked(fetchCurrentFiatRates)
            .mock.calls.map(([params]) => params.ticker);

        expect(requestedTickers).toEqual([
            { symbol: ETH_SYMBOL },
            { symbol: ETH_SYMBOL, tokenAddress: USDT_CONTRACT, protocols: undefined },
        ]);
    });

    it('does not refetch a coin rate on createAccount when a fresh rate is already cached', async () => {
        const now = asTimestamp(Date.now());
        const store = initStore({
            fiat: {
                ...fiatRatesInitialState,
                current: {
                    [getFiatRateKey(ETH_SYMBOL, 'usd')]: {
                        rate: 3000,
                        usdRate: 3000,
                        lastTickerTimestamp: now,
                        lastSuccessfulFetchTimestamp: now,
                        isLoading: false,
                        error: null,
                        ticker: { symbol: ETH_SYMBOL },
                    },
                },
                lastWeek: {
                    [getFiatRateKey(ETH_SYMBOL, 'usd')]: {
                        rate: 2900,
                        lastTickerTimestamp: now,
                        lastSuccessfulFetchTimestamp: now,
                        isLoading: false,
                        error: null,
                        ticker: { symbol: ETH_SYMBOL },
                    },
                },
            },
        });
        const account = createEthAccount('eth2');

        store.dispatch(
            accountsActions.createAccount(
                {
                    ...account,
                    accountInfo: {
                        descriptor: account.descriptor,
                        balance: '100',
                        availableBalance: '100',
                        empty: false,
                        history: { total: 1, unconfirmed: 0 },
                    },
                },
                [ETH_SYMBOL],
            ),
        );
        await waitForThunks();

        expect(fetchCurrentFiatRates).not.toHaveBeenCalled();
        expect(store.getActions().map(({ type }) => type)).toEqual([
            accountsActions.createAccount.type,
        ]);
    });
});
