import { PORTFOLIO_TRACKER_DEVICE_STATE } from '@suite-common/device';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { accountsActions, blockchainInitialState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type AccountInfo } from '@trezor/connect';
import { asGetter, createMockDeps } from '@trezor/dependency-injection';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import {
    type GetAccountInfoThunkState,
    type ImportAccountThunkDeps,
    type ImportAccountThunkState,
    getAccountInfoThunk,
    importAccountThunk,
} from './accountsImportThunks';

jest.mock('@trezor/blockchain-core', () => ({
    ...jest.requireActual('@trezor/blockchain-core'),
    TrezorBlockchain: {
        // The backend echoes the descriptor it was asked for.
        getAccountInfo: jest.fn(({ descriptor }: { descriptor: string }) =>
            Promise.resolve({ success: true, payload: { descriptor } }),
        ),
    },
}));

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    updateFiatRatesThunk: jest.fn(() => ({ type: 'mock/updateFiatRates' })),
}));

const accountInfo: AccountInfo = {
    descriptor: '0x9eA3721B5Bf3b64b4418c38B603154d2D597FAE3',
    balance: '0',
    availableBalance: '0',
    empty: true,
    history: { total: -1, unconfirmed: 0 },
};

const buildState = (symbol: NetworkSymbol, accounts: Account[] = []): ImportAccountThunkState => ({
    wallet: { accounts, blockchain: blockchainInitialState },
    tokenDefinitions: {},
    networks: mockNetworksState([symbol]),
});

describe('importAccountThunk', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it.each([
        { symbol: 'arc', backendType: 'evm-rpc' },
        { symbol: 'eth', backendType: 'blockbook' },
    ] as const)(
        'creates an imported $symbol account on the $backendType backend',
        async ({ symbol, backendType }) => {
            const state = buildState(asNetworkSymbol(symbol));
            const getState = () => state;
            const extra = createMockDeps<ImportAccountThunkDeps>({
                services: { getTokenDefinitionsEnabledNetworks: asGetter(() => []) },
            });
            const { actions, dispatch } = createMockDispatch({ getState, extra });

            await importAccountThunk({
                accountInfo,
                accountLabel: 'Imported',
                symbol: asNetworkSymbol(symbol),
            })(dispatch, getState, extra);

            const createAction = actions.find(accountsActions.createAccount.match);

            expect(createAction?.payload.account.backendType).toBe(backendType);
        },
    );

    it('gives an already imported account the configured backend type when imported again', async () => {
        const symbol = asNetworkSymbol('arc');
        const existingAccount = mockWalletAccount({
            symbol,
            descriptor: asAccountDescriptor(accountInfo.descriptor),
            deviceState: PORTFOLIO_TRACKER_DEVICE_STATE,
            imported: true,
        });
        const state = buildState(symbol, [existingAccount]);
        const getState = () => state;
        const extra = createMockDeps<ImportAccountThunkDeps>({
            services: { getTokenDefinitionsEnabledNetworks: asGetter(() => []) },
        });
        const { actions, dispatch } = createMockDispatch({ getState, extra });

        await importAccountThunk({ accountInfo, accountLabel: 'Imported', symbol })(
            dispatch,
            getState,
            extra,
        );

        const updateAction = actions.find(accountsActions.updateAccount.match);

        expect(updateAction?.payload.account.backendType).toBe('evm-rpc');
    });

    it('assigns an index greater than existing accounts after an earlier imported account is removed', async () => {
        const symbol = asNetworkSymbol('btc');
        const accountB = mockWalletAccount({
            symbol,
            accountType: 'normal',
            index: 1,
            descriptor: asAccountDescriptor(
                'zpub6qSSRL9wLd6LNee7qjDEuULWccP5Vbm5nuX4geBu8zMCQBWsF5Jo5UswLVxFzcbCMr2yQPG27ZhDs1cUGKVH1RmqkG1PFHkEXyHG7EV3ogY',
            ),
            deviceState: PORTFOLIO_TRACKER_DEVICE_STATE,
            imported: true,
        });
        const accountC = mockWalletAccount({
            symbol,
            accountType: 'normal',
            index: 2,
            descriptor: asAccountDescriptor(
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
            ),
            deviceState: PORTFOLIO_TRACKER_DEVICE_STATE,
            imported: true,
        });
        const state = buildState(symbol, [accountB, accountC]);
        const getState = () => state;
        const extra = createMockDeps<ImportAccountThunkDeps>({
            services: { getTokenDefinitionsEnabledNetworks: asGetter(() => []) },
        });
        const { actions, dispatch } = createMockDispatch({ getState, extra });

        await importAccountThunk({
            accountInfo: {
                ...accountInfo,
                descriptor:
                    'zpub6rFR7y4Q2AijBEqTUquhVz398htDFrtymD9xYYfG1m4wAcvPhXNfE3EfH1r1ADqtfSdVCToUG868RvUUkgDKf31mGDtKsAYz2oz2AGutZYs',
            },
            accountLabel: 'Account D',
            symbol,
        })(dispatch, getState, extra);

        const createAction = actions.find(accountsActions.createAccount.match);

        expect(createAction?.payload.account.index).toBe(3);
    });
});

describe('getAccountInfoThunk', () => {
    const requestAccountInfo = async (xpubAddress: string) => {
        const state: GetAccountInfoThunkState = {
            wallet: { blockchain: blockchainInitialState },
            tokenDefinitions: {},
        };
        const getState = () => state;
        const { dispatch } = createMockDispatch({ getState });

        await getAccountInfoThunk({
            symbol: asNetworkSymbol('btc'),
            baseCurrencyCode: 'usd',
            xpubAddress,
        })(dispatch, getState, {});
    };

    it('asks for the canonical descriptor without the firmware checksum the xpub sheet copies', async () => {
        await requestAccountInfo('tr([71d98c03/86h/0h/0h]xpub6CXYp/<0;1>/*)#qmnlgwmu');

        expect(TrezorBlockchain.getAccountInfo).toHaveBeenLastCalledWith(
            expect.objectContaining({
                descriptor: "tr([71d98c03/86'/0'/0']xpub6CXYp/<0;1>/*)",
            }),
        );
    });

    it('leaves a value without a checksum unchanged', async () => {
        await requestAccountInfo('zpub6rFR7y4Q2AijBE');

        expect(TrezorBlockchain.getAccountInfo).toHaveBeenLastCalledWith(
            expect.objectContaining({ descriptor: 'zpub6rFR7y4Q2AijBE' }),
        );
    });
});

describe('importing an already imported account', () => {
    const descriptor = "tr([71d98c03/86'/0'/0']xpub6CXYp/<0;1>/*)";
    const firmwareDescriptor = 'tr([71d98c03/86h/0h/0h]xpub6CXYp/<0;1>/*)';

    it.each([
        { stored: descriptor, scanned: `${firmwareDescriptor}#qmnlgwmu` },
        { stored: `${descriptor}#qmnlgwmu`, scanned: firmwareDescriptor },
    ])('recognises $stored when $scanned is imported', async ({ stored, scanned }) => {
        const symbol = asNetworkSymbol('btc');
        const existingAccount = mockWalletAccount({
            symbol,
            descriptor: asAccountDescriptor(stored),
            deviceState: PORTFOLIO_TRACKER_DEVICE_STATE,
            imported: true,
        });
        const state = buildState(symbol, [existingAccount]);
        const getState = () => state;
        const extra = createMockDeps<ImportAccountThunkDeps>({
            services: { getTokenDefinitionsEnabledNetworks: asGetter(() => []) },
        });
        const { actions, dispatch } = createMockDispatch({ getState, extra });

        const fetchedAccountInfo = await getAccountInfoThunk({
            symbol,
            baseCurrencyCode: 'usd',
            xpubAddress: scanned,
        })(dispatch, getState, extra).unwrap();
        await importAccountThunk({
            accountInfo: { ...accountInfo, descriptor: fetchedAccountInfo.descriptor },
            accountLabel: 'Imported',
            symbol,
        })(dispatch, getState, extra);

        expect(actions.find(accountsActions.updateAccount.match)?.payload.account.key).toBe(
            existingAccount.key,
        );
        expect(actions.find(accountsActions.createAccount.match)).toBeUndefined();
    });
});
