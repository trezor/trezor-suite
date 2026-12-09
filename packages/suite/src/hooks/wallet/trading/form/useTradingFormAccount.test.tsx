import { type CryptoId } from 'invity-api';

import { type HiddenAccountsRootState } from '@suite/account';
import { suiteSettingsInitialState } from '@suite/settings';
import { deviceReducerInitialState } from '@suite-common/device';
import { messageSystemInitialState } from '@suite-common/message-system';
import { initialSuiteSyncDataState, initialSuiteSyncState } from '@suite-common/suite-sync';
import { createSuiteSyncAccountId } from '@suite-common/suite-sync-storage';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    type TradingFormAccountRootState,
    prepareTradingReducer,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { type Account, type AccountKey, asAccountDescriptor } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import type { StaticSessionId } from '@trezor/connect';
import { asWalletDescriptor } from '@trezor/device-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useTradingFormAccount } from './useTradingFormAccount';
import { mockExtraDependenciesForReducers } from '../../../../../mocks/mockExtraDependenciesForReducers';

const ethSymbol = asNetworkSymbol('eth');

const DEVICE_STATE: StaticSessionId = '1stTestnetAddress@device_id:0';
const WALLET_DESCRIPTOR = asWalletDescriptor('1stTestnetAddress');

const FIRST_ELIGIBLE_ACCOUNT: Account = mockWalletAccount({
    symbol: ethSymbol,
    descriptor: asAccountDescriptor('0xFirstEligible'),
    balance: '1000000000000000000',
});
const TRADE_ACCOUNT: Account = mockWalletAccount({
    symbol: ethSymbol,
    descriptor: asAccountDescriptor('0xTradeAccount'),
    balance: '2000000000000000000',
});
const DEFAULT_BTC_ACCOUNT: Account = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('xpubDefaultBtc'),
    balance: '0',
});
const FUNDED_BTC_ACCOUNT: Account = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('xpubFundedBtc'),
    balance: '100000',
});
const SECOND_FUNDED_BTC_ACCOUNT: Account = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('xpubSecondFundedBtc'),
    balance: '100000',
});
const INELIGIBLE_TRADE_ACCOUNT: Account = mockWalletAccount({
    symbol: ethSymbol,
    descriptor: asAccountDescriptor('0xIneligibleTradeAccount'),
    balance: '0',
    tokens: [],
});

const USDT_CONTRACT = '0xdac17f958d2ee523a2206206994597c13d831ec7';
const USDT_CRYPTO_ID = `ethereum--${USDT_CONTRACT}` as CryptoId;

const TOKEN_ACCOUNT: Account = mockWalletAccount({
    symbol: ethSymbol,
    descriptor: asAccountDescriptor('0xTokenAccount'),
    balance: '1000000000000000000',
    tokens: [
        {
            standard: 'ERC20',
            contract: USDT_CONTRACT,
            symbol: 'usdt',
            name: 'Tether USD',
            decimals: 6,
            balance: '10000000',
        },
    ],
});

type TestState = TradingFormAccountRootState & HiddenAccountsRootState;

// Turns account hiding on and marks `hiddenAccounts` hidden in the wallet's Suite Sync data.
const buildHiddenAccountsState = (hiddenAccounts: Account[]): HiddenAccountsRootState => ({
    device: deviceReducerInitialState,
    suiteSettings: { ...suiteSettingsInitialState, experimental: ['hide-accounts'] },
    suiteSync: {
        ...initialSuiteSyncState,
        settings: { ...initialSuiteSyncState.settings, isSuiteSyncEnabled: true },
    },
    suiteSyncData: {
        ...initialSuiteSyncDataState,
        wallets: {
            [WALLET_DESCRIPTOR]: {
                wallet: { walletDescriptor: WALLET_DESCRIPTOR, label: null },
                accounts: Object.fromEntries(
                    hiddenAccounts.map(account => {
                        const id = createSuiteSyncAccountId(account.descriptor, account.symbol);

                        return [
                            id,
                            {
                                id,
                                accountDescriptor: account.descriptor,
                                networkSymbol: account.symbol,
                                label: null,
                                isHidden: true,
                            },
                        ];
                    }),
                ),
                addresses: {},
                outputs: {},
            },
        },
    },
    messageSystem: messageSystemInitialState,
});

const buildState = (
    accounts: Account[],
    sellTradingAccountKey?: AccountKey,
    hiddenAccounts: Account[] = [],
): TestState => ({
    ...buildHiddenAccountsState(hiddenAccounts),
    device: {
        ...deviceReducerInitialState,
        selectedDevice: mockSuiteDevice({ state: { staticSessionId: DEVICE_STATE } }),
    },
    tokenDefinitions: {},
    wallet: {
        accounts,
        selectedAccount: { status: 'none' },
        trading: {
            ...tradingInitialState,
            sell: { ...tradingInitialState.sell, tradingAccountKey: sellTradingAccountKey },
            buy: { ...tradingInitialState.buy, tradingAccountKey: undefined },
            exchange: { ...tradingInitialState.exchange, tradingAccountKey: undefined },
            prefilledFromAccount: { key: undefined, cryptoId: undefined },
        },
    },
});

const renderForSell = (
    sellTradingAccountKey?: AccountKey,
    accounts: Account[] = [FIRST_ELIGIBLE_ACCOUNT, TRADE_ACCOUNT],
    hiddenAccounts: Account[] = [],
) => {
    const { services } = createTestCompositionRoot<void, TestState>({
        preloadedState: buildState(accounts, sellTradingAccountKey, hiddenAccounts),
    });
    const { result } = renderHookWithStoreProvider(() => useTradingFormAccount('sell'), {
        services,
    });

    return result;
};

describe('useTradingFormAccount – sell account across redirect', () => {
    it('preselects the default BTC account when tradingAccountKey is lost and none is prefilled', () => {
        const result = renderForSell(undefined, [FIRST_ELIGIBLE_ACCOUNT, DEFAULT_BTC_ACCOUNT]);

        expect(result.current.account?.key).toBe(DEFAULT_BTC_ACCOUNT.key);
    });

    it('resolves no account when tradingAccountKey is lost and no BTC account exists', () => {
        const result = renderForSell(undefined);

        expect(result.current.account).toBeUndefined();
    });

    it('resolves the trade account when tradingAccountKey is rehydrated from the trade', () => {
        const result = renderForSell(TRADE_ACCOUNT.key);

        expect(result.current.account?.key).toBe(TRADE_ACCOUNT.key);
    });

    it('falls back to a same-symbol eligible account when the rehydrated trade account is not eligible', () => {
        const result = renderForSell(INELIGIBLE_TRADE_ACCOUNT.key, [
            FIRST_ELIGIBLE_ACCOUNT,
            INELIGIBLE_TRADE_ACCOUNT,
        ]);

        expect(result.current.account?.key).not.toBe(INELIGIBLE_TRADE_ACCOUNT.key);
        expect(result.current.account?.key).toBe(FIRST_ELIGIBLE_ACCOUNT.key);
    });

    it('resolves no account when the preferred account is not eligible and no same-symbol account qualifies', () => {
        const result = renderForSell(INELIGIBLE_TRADE_ACCOUNT.key, [INELIGIBLE_TRADE_ACCOUNT]);

        expect(result.current.account).toBeUndefined();
    });
});

describe('useTradingFormAccount – hidden accounts', () => {
    it('preselects a shown account that can trade rather than a hidden one', () => {
        const result = renderForSell(
            undefined,
            [FIRST_ELIGIBLE_ACCOUNT, FUNDED_BTC_ACCOUNT, SECOND_FUNDED_BTC_ACCOUNT],
            [FUNDED_BTC_ACCOUNT],
        );

        expect(result.current.account?.key).toBe(SECOND_FUNDED_BTC_ACCOUNT.key);
    });

    it('keeps a hidden account the user chose for trading', () => {
        const result = renderForSell(
            TRADE_ACCOUNT.key,
            [FIRST_ELIGIBLE_ACCOUNT, TRADE_ACCOUNT],
            [TRADE_ACCOUNT],
        );

        expect(result.current.account?.key).toBe(TRADE_ACCOUNT.key);
    });
});

describe('useTradingFormAccount – prefilled token', () => {
    it('keeps the prefilled token as the default crypto id after the prefill is consumed', () => {
        const tradingReducer = prepareTradingReducer(mockExtraDependenciesForReducers);
        const baseState = buildState([TOKEN_ACCOUNT]);
        const state: TestState = {
            ...baseState,
            tokenDefinitions: {
                [ethSymbol]: {
                    coin: {
                        error: false,
                        isLoading: false,
                        data: [USDT_CONTRACT],
                        hide: [],
                        show: [],
                    },
                },
            },
            wallet: {
                ...baseState.wallet,
                trading: {
                    ...baseState.wallet.trading,
                    prefilledFromAccount: { key: TOKEN_ACCOUNT.key, cryptoId: USDT_CRYPTO_ID },
                },
            },
        };
        const { services } = createTestCompositionRoot<void, TestState>({
            reducer: (currentState: TestState = state, action) => ({
                ...currentState,
                wallet: {
                    ...currentState.wallet,
                    trading: tradingReducer(currentState.wallet.trading, action),
                },
            }),
            preloadedState: state,
        });
        const { result } = renderHookWithStoreProvider(() => useTradingFormAccount('exchange'), {
            services,
        });

        expect(services.store.getState().wallet.trading.prefilledFromAccount.key).toBeUndefined();
        expect(result.current.defaultCryptoId).toBe(USDT_CRYPTO_ID);
    });
});
