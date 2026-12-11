import { combineReducers } from '@reduxjs/toolkit';

import { fetchCurrentFiatRates, fetchLastWeekFiatRates } from '@suite-common/fiat-services';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type TokenDefinitionsRootState } from '@suite-common/token-definitions';
import { toTokenAddress } from '@suite-common/tokens';
import { asTimestamp } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { prepareFiatRatesMiddleware } from './fiatRatesMiddleware';
import { fiatRatesInitialState, prepareFiatRatesReducer } from './fiatRatesReducer';
import { type FiatRatesRootState } from './fiatRatesTypes';
import { mockSetAccountAddMetadata } from '../../mocks';
import { accountsActions } from '../accounts/accountsActions';
import { type AccountsRootState, prepareAccountsReducer } from '../accounts/accountsReducer';
import { type BlockchainRootState, blockchainInitialState } from '../blockchain/blockchainReducer';
import {
    type WalletSettingsRootState,
    initialWalletSettingsState,
} from '../settings/walletSettingsReducer';

jest.mock('@suite-common/fiat-services', () => ({
    fetchCurrentFiatRates: jest.fn(),
    fetchLastWeekFiatRates: jest.fn(),
}));

const accountsReducer = prepareAccountsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    actions: { setAccountAddMetadata: mockSetAccountAddMetadata() },
    reducers: { storageLoadAccounts: mockReducer() },
});

const fiatRatesReducer = prepareFiatRatesReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadHistoricRates: mockReducer() },
});

const SOL = asNetworkSymbol('sol');
const KNOWN_SOL_TOKEN = toTokenAddress('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
const ZERO_BALANCE_KNOWN_SOL_TOKEN = toTokenAddress('Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB');
const UNVERIFIED_SOL_TOKEN = toTokenAddress('UnverifiedSpamMint1111111111111111111111111');

type TestStoreState = AccountsRootState &
    BlockchainRootState &
    FiatRatesRootState &
    WalletSettingsRootState &
    TokenDefinitionsRootState;

const initStore = () =>
    createTestCompositionRoot<void, TestStoreState>({
        middleware: [prepareFiatRatesMiddleware(() => ({}))],
        reducer: {
            wallet: combineReducers({
                accounts: accountsReducer,
                blockchain: (state = blockchainInitialState) => state,
                fiat: fiatRatesReducer,
                settings: (state = initialWalletSettingsState) => state,
            }),
            tokenDefinitions: (state = {}) => state,
        },
        preloadedState: {
            wallet: {
                accounts: [],
                blockchain: blockchainInitialState,
                fiat: fiatRatesInitialState,
                settings: initialWalletSettingsState,
            },
            tokenDefinitions: {
                [SOL]: {
                    coin: {
                        data: [KNOWN_SOL_TOKEN, ZERO_BALANCE_KNOWN_SOL_TOKEN],
                        error: false,
                        isLoading: false,
                        hide: [],
                        show: [],
                    },
                    nft: {
                        data: undefined,
                        error: false,
                        isLoading: false,
                        hide: [],
                        show: [],
                    },
                },
            },
        },
    }).services.store;

const waitForThunks = () => new Promise(resolve => setTimeout(resolve, 0));

describe('prepareFiatRatesMiddleware', () => {
    beforeEach(() => {
        jest.mocked(fetchCurrentFiatRates).mockResolvedValue({
            rate: 1,
            usdRate: 1,
            lastTickerTimestamp: asTimestamp(1_700_000_000),
        });
        jest.mocked(fetchLastWeekFiatRates).mockResolvedValue(null);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('fetches rates only for allowed positive-balance tokens when an account is created', async () => {
        const store = initStore();
        const account = mockWalletAccount({
            symbol: SOL,
            descriptor: asAccountDescriptor('SolanaAccount1'),
        });

        store.dispatch(
            accountsActions.createAccount(
                {
                    ...account,
                    accountInfo: {
                        descriptor: account.descriptor,
                        balance: '0',
                        availableBalance: '0',
                        empty: false,
                        history: { total: 0, unconfirmed: 0 },
                        tokens: [
                            mockAccountToken({
                                contract: KNOWN_SOL_TOKEN,
                                symbol: 'USDC',
                                balance: '1000000',
                                decimals: 6,
                            }),
                            mockAccountToken({
                                contract: ZERO_BALANCE_KNOWN_SOL_TOKEN,
                                symbol: 'USDT',
                                balance: '0',
                                decimals: 6,
                            }),
                            mockAccountToken({
                                contract: UNVERIFIED_SOL_TOKEN,
                                symbol: 'SPAM',
                                balance: '999000000',
                                decimals: 6,
                            }),
                        ],
                    },
                },
                [SOL],
            ),
        );
        await waitForThunks();

        const currentRates = store.getState().wallet.fiat.current;

        expect(currentRates[getFiatRateKey(SOL, 'usd')]?.rate).toBe(1);
        expect(currentRates[getFiatRateKey(SOL, 'usd', KNOWN_SOL_TOKEN)]?.rate).toBe(1);
        expect(
            currentRates[getFiatRateKey(SOL, 'usd', ZERO_BALANCE_KNOWN_SOL_TOKEN)],
        ).toBeUndefined();
        expect(currentRates[getFiatRateKey(SOL, 'usd', UNVERIFIED_SOL_TOKEN)]).toBeUndefined();
    });
});
