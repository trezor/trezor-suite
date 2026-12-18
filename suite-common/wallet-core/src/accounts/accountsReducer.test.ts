import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import {
    mockAccountToken,
    mockWalletAccount,
    networkSpecificDefaultStellar,
} from '@suite-common/wallet-types/mocks';
import { type AccountInfo } from '@trezor/connect';
import type { Bip43Path } from '@trezor/crypto-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { accountsActions } from './accountsActions';
import { type AccountsRootState, prepareAccountsReducer } from './accountsReducer';
import { mockSetAccountAddMetadata } from '../../mocks';

const accountsReducer = prepareAccountsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    actions: { setAccountAddMetadata: mockSetAccountAddMetadata() },
    reducers: { storageLoadAccounts: mockReducer() },
});
const btcSymbol = asNetworkSymbol('btc');
const ltcSymbol = asNetworkSymbol('ltc');
const supportedNetworks = [btcSymbol, ltcSymbol];

interface InitStoreArgs {
    preloadedState?: AccountsRootState;
}

const initStore = ({ preloadedState }: InitStoreArgs = {}) =>
    createTestCompositionRoot<void, AccountsRootState>({
        reducer: { wallet: combineReducers({ accounts: accountsReducer }) },
        preloadedState,
    }).services.store;
const getAccount = (a?: Partial<Account>) => ({
    descriptor: 'xpubDeFauLT1',
    symbol: btcSymbol,
    history: {},
    ...a,
});

const testBip43Path: Bip43Path = "m/84'/0'/0'";

describe('Account Reducer', () => {
    // accountActions.createAccount function is already tested by "discoveryActions"
    // it's pointless to write a complex tests for it
    it('Create account', () => {
        const store = initStore();
        store.dispatch(
            accountsActions.createAccount(
                {
                    deviceState: '1stTestnetAddress@device_id:0',
                    index: 0,
                    path: testBip43Path,
                    accountType: 'normal',
                    symbol: btcSymbol,
                    accountInfo: {
                        descriptor: 'XPUB',
                        path: testBip43Path,
                        empty: false,
                        balance: '0',
                        availableBalance: '0',
                        tokens: [],
                        history: {
                            total: 0,
                            transactions: [],
                            unconfirmed: 0,
                        },
                    },
                    visible: true,
                },
                supportedNetworks,
            ),
        );
        expect(store.getState().wallet.accounts.length).toEqual(1);
    });

    it('Create account inserts accounts sorted by coin', () => {
        const store = initStore();
        const createAccountPayload = (
            symbol: Account['symbol'],
            accountType: Account['accountType'],
            index: number,
        ) => ({
            deviceState: '1stTestnetAddress@device_id:0' as const,
            index,
            path: testBip43Path,
            accountType,
            symbol,
            accountInfo: {
                descriptor: `XPUB_${symbol}_${accountType}_${index}`,
                path: testBip43Path,
                empty: false,
                balance: '0',
                availableBalance: '0',
                tokens: [],
                history: {
                    total: 0,
                    transactions: [],
                    unconfirmed: 0,
                },
            },
            visible: true,
        });

        store.dispatch(
            accountsActions.createAccount(
                createAccountPayload(ltcSymbol, 'normal', 0),
                supportedNetworks,
            ),
        );
        store.dispatch(
            accountsActions.createAccount(
                createAccountPayload(btcSymbol, 'legacy', 0),
                supportedNetworks,
            ),
        );
        store.dispatch(
            accountsActions.createAccount(
                createAccountPayload(btcSymbol, 'normal', 1),
                supportedNetworks,
            ),
        );
        store.dispatch(
            accountsActions.createAccount(
                createAccountPayload(btcSymbol, 'normal', 0),
                supportedNetworks,
            ),
        );

        expect(
            store.getState().wallet.accounts.map(a => `${a.symbol}/${a.accountType}/${a.index}`),
        ).toEqual(['btc/normal/0', 'btc/normal/1', 'btc/legacy/0', 'ltc/normal/0']);
    });

    it('Change account visibility', () => {
        const store = initStore({
            preloadedState: {
                wallet: {
                    accounts: [
                        getAccount({
                            symbol: ltcSymbol,
                            path: testBip43Path,
                            visible: false,
                        }) as Account,
                    ],
                },
            },
        });

        store.dispatch(
            accountsActions.changeAccountVisibility(
                getAccount({
                    symbol: ltcSymbol,
                    path: testBip43Path,
                    visible: false,
                }) as Account,
            ),
        );
        expect(store.getState().wallet.accounts[0]).toEqual(
            getAccount({ symbol: ltcSymbol, path: testBip43Path, visible: true }),
        );
    });

    it('Change account visibility (account not found)', () => {
        const store = initStore();
        const spyWarn = jest.spyOn(console, 'warn').mockImplementation();
        store.dispatch(
            accountsActions.changeAccountVisibility(
                getAccount({
                    symbol: ltcSymbol,
                    path: testBip43Path,
                    visible: false,
                }) as Account,
            ),
        );
        expect(spyWarn).toHaveBeenCalledTimes(1);
        spyWarn.mockRestore();

        expect(store.getState().wallet.accounts.length).toEqual(0);
    });

    describe('locally tracked tokens', () => {
        const WETH_ADDRESS = '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2';

        const ethereumAccount = mockWalletAccount({
            symbol: asNetworkSymbol('eth'),
            deviceState: '1stTestnetAddress@device_id:0',
        });

        const wethAccountToken = mockAccountToken({
            contract: WETH_ADDRESS,
            symbol: 'WETH',
            balance: '1.5',
        });

        const accountInfo: AccountInfo = {
            descriptor: ethereumAccount.descriptor,
            balance: '1000',
            availableBalance: '1000',
            empty: false,
            history: { total: 1, unconfirmed: 0, transactions: [] },
            tokens: [],
            misc: { nonce: '2' },
        };

        const initStoreWithTrackedToken = () =>
            initStore({
                preloadedState: {
                    wallet: {
                        accounts: [{ ...ethereumAccount, tokens: [wethAccountToken] }],
                    },
                },
            });

        it('keeps a locally tracked token when an update from an older snapshot omits it', () => {
            const store = initStoreWithTrackedToken();

            // The stale snapshot and the account info payload know nothing about the token.
            store.dispatch(accountsActions.updateAccount(ethereumAccount, accountInfo));

            expect(store.getState().wallet.accounts[0]?.tokens).toEqual([
                expect.objectContaining({ contract: WETH_ADDRESS, balance: '1.5' }),
            ]);
        });

        it('drops an NFT omitted by a backend refresh and retains locally tracked WETH', () => {
            const nft = mockAccountToken({ standard: 'ERC721', contract: '0x1', balance: '1' });
            const store = initStore({
                preloadedState: {
                    wallet: {
                        accounts: [{ ...ethereumAccount, tokens: [wethAccountToken, nft] }],
                    },
                },
            });

            store.dispatch(accountsActions.updateAccount(ethereumAccount, accountInfo));

            expect(store.getState().wallet.accounts[0]?.tokens).toEqual([wethAccountToken]);
        });

        it('preserves NFTs during duplicate account discovery without token data', () => {
            const nft = mockAccountToken({ standard: 'ERC721', contract: '0x1', balance: '1' });
            const rediscovery = accountsActions.createAccount(
                { ...ethereumAccount, accountInfo: { ...accountInfo, tokens: undefined } },
                [ethereumAccount.symbol],
            );
            const currentAccount = { ...rediscovery.payload.account, tokens: [nft] };
            const store = initStore({ preloadedState: { wallet: { accounts: [currentAccount] } } });

            store.dispatch(rediscovery);

            expect(store.getState().wallet.accounts[0]?.tokens).toEqual([nft]);
        });

        it('preserves an NFT omitted by an update without a backend refresh', () => {
            const nft = mockAccountToken({ standard: 'ERC1155', contract: '0x1', balance: '1' });
            const currentAccount = { ...ethereumAccount, tokens: [nft] };
            const store = initStore({ preloadedState: { wallet: { accounts: [currentAccount] } } });

            store.dispatch(accountsActions.updateAccount(ethereumAccount));

            expect(store.getState().wallet.accounts[0]?.tokens).toEqual([nft]);
        });

        it('does not duplicate a tracked token once the update reports it itself', () => {
            const store = initStoreWithTrackedToken();

            store.dispatch(
                accountsActions.updateAccount(ethereumAccount, {
                    ...accountInfo,
                    tokens: [
                        {
                            standard: 'ERC20',
                            contract: WETH_ADDRESS,
                            symbol: 'WETH',
                            name: 'Wrapped Ether',
                            decimals: 18,
                            balance: '2500000000000000000',
                        },
                    ],
                }),
            );

            expect(store.getState().wallet.accounts[0]?.tokens).toEqual([
                expect.objectContaining({ contract: WETH_ADDRESS, balance: '2.5' }),
            ]);
        });

        const CONTRACT_ID = 'CBI7UCH5KGSVQRO5H4SUCZUTZABCITZLRHQQZTWL2TK4RZ72TAR6IHRV';

        const stellarAccount = mockWalletAccount(
            {
                symbol: asNetworkSymbol('xlm'),
                deviceState: '1stTestnetAddress@device_id:0',
            },
            networkSpecificDefaultStellar,
        );

        const contractToken = mockAccountToken({
            standard: 'STELLAR-CONTRACT',
            contract: CONTRACT_ID,
            symbol: 'DEJTRSY',
            balance: '42',
        });

        const stellarAccountInfo: AccountInfo = {
            descriptor: stellarAccount.descriptor,
            balance: '1000',
            availableBalance: '1000',
            empty: false,
            history: { total: 1, unconfirmed: 0, transactions: [] },
            tokens: [],
        };

        const initStoreWithContractToken = () =>
            initStore({
                preloadedState: {
                    wallet: { accounts: [{ ...stellarAccount, tokens: [contractToken] }] },
                },
            });

        it('keeps a watched contract token when discovery reports the account without it', () => {
            const store = initStoreWithContractToken();

            store.dispatch(
                accountsActions.createAccount(
                    {
                        deviceState: stellarAccount.deviceState,
                        index: stellarAccount.index,
                        path: stellarAccount.path as Bip43Path,
                        accountType: stellarAccount.accountType,
                        symbol: stellarAccount.symbol,
                        accountInfo: { ...stellarAccountInfo, path: stellarAccount.path },
                        visible: true,
                    },
                    [stellarAccount.symbol],
                ),
            );

            expect(store.getState().wallet.accounts[0]?.tokens).toEqual([
                expect.objectContaining({ contract: CONTRACT_ID }),
            ]);
        });

        it('drops a contract token a targeted account fetch no longer reports', () => {
            const store = initStoreWithContractToken();

            store.dispatch(accountsActions.updateAccount(stellarAccount, stellarAccountInfo));

            expect(store.getState().wallet.accounts[0]?.tokens).toEqual([]);
        });

        it('keeps a contract token the node would not answer for on a targeted fetch', () => {
            const store = initStoreWithContractToken();

            store.dispatch(
                accountsActions.updateAccount(stellarAccount, {
                    ...stellarAccountInfo,
                    misc: {
                        ...networkSpecificDefaultStellar.misc,
                        stellarUnreadableContracts: [CONTRACT_ID],
                    },
                }),
            );

            expect(store.getState().wallet.accounts[0]?.tokens).toEqual([
                expect.objectContaining({ contract: CONTRACT_ID, balance: '42' }),
            ]);
        });

        it('still drops a contract token the node did answer for', () => {
            const store = initStoreWithContractToken();

            store.dispatch(
                accountsActions.updateAccount(stellarAccount, {
                    ...stellarAccountInfo,
                    misc: {
                        ...networkSpecificDefaultStellar.misc,
                        stellarUnreadableContracts: [
                            'CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75',
                        ],
                    },
                }),
            );

            expect(store.getState().wallet.accounts[0]?.tokens).toEqual([]);
        });

        it('adds tokens to the account via addAccountTokens', () => {
            const store = initStore({
                preloadedState: { wallet: { accounts: [ethereumAccount] } },
            });

            store.dispatch(
                accountsActions.addAccountTokens(ethereumAccount.key, [wethAccountToken]),
            );

            expect(store.getState().wallet.accounts[0]?.tokens).toEqual([
                expect.objectContaining({ contract: WETH_ADDRESS, balance: '1.5' }),
            ]);
        });
    });

    describe('cardano staking on update', () => {
        const delegatedStaking = {
            address: 'stake1uxzutrtmxwv2rf2j3hdpps66ch0jydmkr58vwgnetddcdwg32u4rc',
            isActive: true,
            rewards: '173289',
            poolId: 'pool1pu5jlj4q9w9jlxeu370a3c9myx47md5j5m2str0naunn2q3lkdy',
            drep: null,
        };

        const cardanoAccount = mockWalletAccount(
            { symbol: asNetworkSymbol('ada') },
            { misc: { staking: delegatedStaking } },
        );

        const accountInfo: AccountInfo = {
            descriptor: cardanoAccount.descriptor,
            balance: '27429803',
            availableBalance: '27256514',
            empty: false,
            history: { total: 14, unconfirmed: 0, transactions: [] },
        };

        const initStoreWithCardanoAccount = () =>
            initStore({ preloadedState: { wallet: { accounts: [cardanoAccount] } } });

        it('keeps the stored staking block when the update carries none', () => {
            const store = initStoreWithCardanoAccount();

            store.dispatch(accountsActions.updateAccount(cardanoAccount, accountInfo));

            expect(store.getState().wallet.accounts[0]?.misc).toEqual({
                staking: delegatedStaking,
            });
        });

        it('replaces the stored staking block when the update carries one', () => {
            const store = initStoreWithCardanoAccount();
            const deregisteredStaking = {
                ...delegatedStaking,
                isActive: false,
                rewards: '0',
                poolId: null,
            };

            store.dispatch(
                accountsActions.updateAccount(cardanoAccount, {
                    ...accountInfo,
                    misc: { staking: deregisteredStaking },
                }),
            );

            expect(store.getState().wallet.accounts[0]?.misc).toEqual({
                staking: deregisteredStaking,
            });
        });
    });
});
