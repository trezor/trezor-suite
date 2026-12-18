import { combineReducers } from '@reduxjs/toolkit';

import { type AnalyticsDep, type AnalyticsSharedEvents } from '@suite-common/analytics';
import { fetchCurrentFiatRates, fetchLastWeekFiatRates } from '@suite-common/fiat-services';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    DefinitionType,
    type TokenDefinitionsRootState,
    getTokenDefinitionThunk,
    prepareTokenDefinitionsReducer,
} from '@suite-common/token-definitions';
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
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import type { TokenInfo } from '@trezor/blockchain-link-types';
import { type DeviceUniquePath } from '@trezor/connect';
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
import { selectAccountTickersToBeUpdated, selectTickersToBeUpdated } from './fiatRatesSelectors';
import { updateFiatRatesThunk } from './fiatRatesThunks';
import { type FiatRatesRootState, type FiatRatesState } from './fiatRatesTypes';
import { mockSetAccountAddMetadata } from '../../mocks';
import { accountsActions } from '../accounts/accountsActions';
import { type AccountsRootState, prepareAccountsReducer } from '../accounts/accountsReducer';
import { type BlockchainRootState, blockchainInitialState } from '../blockchain/blockchainReducer';
import { discoveryInitialState, prepareDiscoveryReducer } from '../discovery/discoveryReducer';
import { updateDiscoveryThunk } from '../discovery/discoveryStateThunks';
import { type DiscoveryRootState } from '../discovery/discoveryTypes';
import {
    type WalletSettingsRootState,
    initialWalletSettingsState,
    prepareWalletSettingsReducer,
} from '../settings/walletSettingsReducer';

jest.mock('@suite-common/fiat-services', () => ({
    fetchCurrentFiatRates: jest.fn(),
    fetchLastWeekFiatRates: jest.fn(),
}));

const BTC_SYMBOL = asNetworkSymbol('btc');
const ETH_SYMBOL = asNetworkSymbol('eth');
const USDT_CONTRACT = toTokenAddress('0xdac17f958d2ee523a2206206994597c13d831ec7');
const ZERO_BALANCE_CONTRACT = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
const UNKNOWN_CONTRACT = toTokenAddress('0x128cc466b61f542da60c70e3aa11c10e19b84edb');
const DEVICE_PATH = 'device-1' as DeviceUniquePath;

const accountsReducer = prepareAccountsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    actions: { setAccountAddMetadata: mockSetAccountAddMetadata() },
    reducers: { storageLoadAccounts: mockReducer() },
});

const discoveryReducer = prepareDiscoveryReducer(undefined);

const fiatRatesReducer = prepareFiatRatesReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadHistoricRates: mockReducer() },
});

const walletSettingsReducer = prepareWalletSettingsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadWalletSettings: mockReducer() },
});

const tokenDefinitionsReducer = prepareTokenDefinitionsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadTokenManagement: mockReducer() },
});

type TestState = AccountsRootState &
    BlockchainRootState &
    DiscoveryRootState &
    FiatRatesRootState &
    TokenDefinitionsRootState &
    WalletSettingsRootState;

type InitStoreParams = {
    accounts?: Account[];
    fiat?: FiatRatesState;
    tokenDefinitions?: TokenDefinitionsRootState['tokenDefinitions'];
};

const defaultTokenDefinitions: TokenDefinitionsRootState['tokenDefinitions'] = {
    [ETH_SYMBOL]: {
        coin: {
            data: [USDT_CONTRACT, ZERO_BALANCE_CONTRACT],
            error: false,
            isLoading: false,
            hide: [],
            show: [],
        },
    },
};

const initStore = ({
    accounts = [],
    fiat = fiatRatesInitialState,
    tokenDefinitions = defaultTokenDefinitions,
}: InitStoreParams = {}) => {
    let getExtra: () => FiatRatesMiddlewareDeps = () => {
        throw new Error('Services are not composed yet');
    };

    return createTestCompositionRoot<
        WithServices<FiatRatesCoordinatorDep & AnalyticsDep>,
        TestState
    >({
        services: ({ dispatch, getState }) => {
            const fiatRatesCoordinator = createFiatRatesCoordinator({
                defaultRateTypes: ['current', 'lastWeek'],
                getTickersToBeUpdated: toGetter(getState, selectTickersToBeUpdated),
                getAccountTickersToBeUpdated: toGetter(getState, selectAccountTickersToBeUpdated),
                updateFiatRates: params => dispatch(updateFiatRatesThunk(params)).unwrap(),
            });
            getExtra = () => ({ services: { fiatRatesCoordinator } });

            return { fiatRatesCoordinator, analytics: mockAnalytics<AnalyticsSharedEvents>() };
        },
        middleware: [prepareFiatRatesMiddleware(() => getExtra())],
        reducer: {
            wallet: combineReducers({
                accounts: accountsReducer,
                blockchain: (state = blockchainInitialState) => state,
                discovery: discoveryReducer,
                fiat: fiatRatesReducer,
                settings: walletSettingsReducer,
            }),
            tokenDefinitions: tokenDefinitionsReducer,
        },
        preloadedState: {
            wallet: {
                accounts,
                blockchain: blockchainInitialState,
                discovery: discoveryInitialState,
                fiat,
                settings: initialWalletSettingsState,
            },
            tokenDefinitions,
        },
    }).services.store;
};

const createBtcAccount = (descriptor: string) =>
    mockWalletAccount({
        symbol: BTC_SYMBOL,
        descriptor: asAccountDescriptor(descriptor),
    });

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
        const tokens: TokenInfo[] = [
            {
                contract: USDT_CONTRACT,
                standard: 'ERC20',
                name: 'Tether',
                symbol: 'USDT',
                decimals: 6,
                balance: '1000000',
            },
            {
                contract: ZERO_BALANCE_CONTRACT,
                standard: 'ERC20',
                name: 'USD Coin',
                symbol: 'USDC',
                decimals: 6,
                balance: '0',
            },
            {
                contract: UNKNOWN_CONTRACT,
                standard: 'ERC20',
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

    it('fetches only tickers from the created or updated account without scanning other accounts', async () => {
        const btcAccount = createBtcAccount('btc1');
        const ethAccount = createEthAccount('eth1');
        const store = initStore({ accounts: [btcAccount] });

        store.dispatch(
            accountsActions.createAccount(
                {
                    ...ethAccount,
                    accountInfo: {
                        descriptor: ethAccount.descriptor,
                        balance: '100',
                        availableBalance: '100',
                        empty: false,
                        history: { total: 1, unconfirmed: 0 },
                    },
                },
                [BTC_SYMBOL, ETH_SYMBOL],
            ),
        );
        await waitForThunks();

        expect(
            jest.mocked(fetchCurrentFiatRates).mock.calls.map(([params]) => params.ticker),
        ).toEqual([{ symbol: ETH_SYMBOL }]);

        jest.mocked(fetchCurrentFiatRates).mockClear();

        store.dispatch(
            accountsActions.updateAccount({
                ...ethAccount,
                tokens: [
                    {
                        contract: USDT_CONTRACT,
                        standard: 'ERC20',
                        name: 'Tether',
                        symbol: 'USDT',
                        decimals: 6,
                        balance: '500000',
                    },
                ],
            }),
        );
        await waitForThunks();

        expect(
            jest.mocked(fetchCurrentFiatRates).mock.calls.map(([params]) => params.ticker),
        ).toEqual([{ symbol: ETH_SYMBOL, tokenAddress: USDT_CONTRACT, protocols: undefined }]);
    });

    it('fetches newly allowed token rates when coin token definitions finish loading', async () => {
        const ethAccount: Account = {
            ...createEthAccount('eth1'),
            tokens: [
                {
                    contract: USDT_CONTRACT,
                    standard: 'ERC20',
                    name: 'Tether',
                    symbol: 'USDT',
                    decimals: 6,
                    balance: '1000000',
                },
            ],
        };
        const store = initStore({
            accounts: [ethAccount],
            tokenDefinitions: {
                [ETH_SYMBOL]: {
                    coin: {
                        data: undefined,
                        error: false,
                        isLoading: true,
                        hide: [],
                        show: [],
                    },
                    nft: {
                        data: undefined,
                        error: false,
                        isLoading: true,
                        hide: [],
                        show: [],
                    },
                },
            },
        });

        store.dispatch(
            getTokenDefinitionThunk.fulfilled([], 'req-nft', {
                symbol: ETH_SYMBOL,
                type: DefinitionType.NFT,
            }),
        );
        await waitForThunks();
        expect(fetchCurrentFiatRates).not.toHaveBeenCalled();

        store.dispatch(
            getTokenDefinitionThunk.fulfilled([USDT_CONTRACT], 'req-coin', {
                symbol: ETH_SYMBOL,
                type: DefinitionType.COIN,
            }),
        );
        await waitForThunks();

        expect(
            jest.mocked(fetchCurrentFiatRates).mock.calls.map(([params]) => params.ticker),
        ).toEqual([
            { symbol: ETH_SYMBOL },
            { symbol: ETH_SYMBOL, tokenAddress: USDT_CONTRACT, protocols: undefined },
        ]);
    });

    it('fetches missing wallet rates on discovery completion', async () => {
        const btcAccount = createBtcAccount('btc1');
        const store = initStore({ accounts: [btcAccount] });

        await store.dispatch(
            updateDiscoveryThunk({
                status: { status: 'complete' },
                path: DEVICE_PATH,
                isSilent: true,
            }),
        );
        await waitForThunks();

        expect(
            jest.mocked(fetchCurrentFiatRates).mock.calls.map(([params]) => params.ticker),
        ).toEqual([{ symbol: BTC_SYMBOL }]);
    });
});
