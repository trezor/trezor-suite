import {
    PORTFOLIO_TRACKER_DEVICE_STATE,
    deviceActions,
    deviceInitialState,
    portfolioTrackerDevice,
} from '@suite-common/device';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type AccountInfo, type StaticSessionId } from '@trezor/connect';
import { asGetter, createMockDeps } from '@trezor/dependency-injection';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { accountsActions } from './accountsActions';
import {
    type AddWatchOnlyAccountThunkDeps,
    type AddWatchOnlyAccountThunkState,
    type FetchWatchOnlyAccountInfoThunkState,
    addWatchOnlyAccountThunk,
    fetchWatchOnlyAccountInfoThunk,
    looksLikeExtendedPrivateKey,
} from './watchOnlyAccountThunks';
import { blockchainInitialState } from '../blockchain/blockchainReducer';

const trezorWalletState = 'state@wallet:1' as StaticSessionId;

const accountInfo: AccountInfo = {
    descriptor: '0x9eA3721B5Bf3b64b4418c38B603154d2D597FAE3',
    balance: '0',
    availableBalance: '0',
    empty: true,
    history: { total: -1, unconfirmed: 0 },
};

const buildState = (
    symbol: NetworkSymbol,
    accounts: Account[] = [],
    devices: TrezorDevice[] = [],
) =>
    ({
        wallet: { accounts, blockchain: blockchainInitialState },
        tokenDefinitions: {},
        networks: mockNetworksState([symbol]),
        device: {
            ...deviceInitialState,
            devices,
            selectedDevice: mockSuiteDevice({ state: { staticSessionId: trezorWalletState } }),
        },
    }) as AddWatchOnlyAccountThunkState & FetchWatchOnlyAccountInfoThunkState;

const addWatchOnlyAccount = async (
    state: AddWatchOnlyAccountThunkState,
    payload: Parameters<typeof addWatchOnlyAccountThunk>[0],
) => {
    const getState = () => state;
    const extra = createMockDeps<AddWatchOnlyAccountThunkDeps>({
        services: { getTokenDefinitionsEnabledNetworks: asGetter(() => []) },
    });
    const { actions, dispatch } = createMockDispatch({ getState, extra });
    const result = await addWatchOnlyAccountThunk(payload)(dispatch, getState, extra);

    return {
        result,
        createdAccount: actions.find(accountsActions.createAccount.match),
        createdWallet: actions.find(deviceActions.createDeviceInstance.match),
    };
};

describe('looksLikeExtendedPrivateKey', () => {
    it.each(['xprvFake', 'zprvFake', 'tprvFake', 'Ltpvfake', 'dgpvFake', '  yprvFake'])(
        'tells %s is a private key',
        descriptor => {
            expect(looksLikeExtendedPrivateKey(descriptor)).toBe(true);
        },
    );

    it.each(['xpubFake', 'zpubFake', 'tpubFake', 'Ltubfake', 'dgubFake', accountInfo.descriptor])(
        'lets %s through',
        descriptor => {
            expect(looksLikeExtendedPrivateKey(descriptor)).toBe(false);
        },
    );
});

describe('fetchWatchOnlyAccountInfoThunk', () => {
    it('never asks a backend about a private key', async () => {
        const getAccountInfo = jest.spyOn(TrezorBlockchain, 'getAccountInfo');
        const state = buildState(asNetworkSymbol('btc'));
        const getState = () => state;
        const { dispatch } = createMockDispatch({ getState });

        const result = await fetchWatchOnlyAccountInfoThunk({
            symbol: asNetworkSymbol('btc'),
            descriptor: 'xprvFake',
        })(dispatch, getState, {});

        expect(result.payload).toEqual({ error: 'private-key' });
        expect(getAccountInfo).not.toHaveBeenCalled();
    });
});

describe('addWatchOnlyAccountThunk', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('adds the account to the watch-only wallet, not to the selected Trezor wallet', async () => {
        const symbol = asNetworkSymbol('eth');
        const { createdAccount } = await addWatchOnlyAccount(buildState(symbol), {
            accountInfo,
            accountLabel: 'Hot wallet',
            symbol,
        });

        expect(createdAccount?.payload.account).toMatchObject({
            deviceState: PORTFOLIO_TRACKER_DEVICE_STATE,
            accountType: 'imported',
            imported: true,
            path: '',
            index: 0,
            accountLabel: 'Hot wallet',
        });
    });

    it('creates the watch-only wallet with its first account and never twice', async () => {
        const symbol = asNetworkSymbol('eth');
        const first = await addWatchOnlyAccount(buildState(symbol), { accountInfo, symbol });
        const next = await addWatchOnlyAccount(buildState(symbol, [], [portfolioTrackerDevice]), {
            accountInfo,
            symbol,
        });

        expect(first.createdWallet?.payload.device).toBe(portfolioTrackerDevice);
        expect(next.createdWallet).toBeUndefined();
    });

    it.each([
        { symbol: 'arc', backendType: 'evm-rpc' },
        { symbol: 'eth', backendType: 'blockbook' },
    ] as const)(
        'creates the $symbol account on the $backendType backend',
        async ({ symbol, backendType }) => {
            const { createdAccount } = await addWatchOnlyAccount(
                buildState(asNetworkSymbol(symbol)),
                { accountInfo, symbol: asNetworkSymbol(symbol) },
            );

            expect(createdAccount?.payload.account.backendType).toBe(backendType);
        },
    );

    it('counts the index over the accounts of the watch-only wallet', async () => {
        const symbol = asNetworkSymbol('eth');
        const trezorAccount = mockWalletAccount({
            symbol,
            accountType: 'normal',
            index: 5,
            deviceState: trezorWalletState,
        });
        const watchOnlyAccount = mockWalletAccount({
            symbol,
            accountType: 'imported',
            imported: true,
            index: 1,
            descriptor: asAccountDescriptor('0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045'),
            deviceState: PORTFOLIO_TRACKER_DEVICE_STATE,
        });
        const { createdAccount } = await addWatchOnlyAccount(
            buildState(symbol, [trezorAccount, watchOnlyAccount]),
            { accountInfo, symbol },
        );

        expect(createdAccount?.payload.account.index).toBe(2);
    });

    it('is rejected for an account the watch-only wallet already has', async () => {
        const symbol = asNetworkSymbol('eth');
        const watchOnlyAccount = mockWalletAccount({
            symbol,
            accountType: 'imported',
            imported: true,
            descriptor: asAccountDescriptor(accountInfo.descriptor),
            deviceState: PORTFOLIO_TRACKER_DEVICE_STATE,
        });
        const { result, createdAccount } = await addWatchOnlyAccount(
            buildState(symbol, [watchOnlyAccount]),
            { accountInfo, symbol },
        );

        expect(createdAccount).toBeUndefined();
        expect(result.payload).toEqual({ error: 'already-in-wallet' });
    });

    it('tracks an address even when a Trezor wallet holds its key', async () => {
        const symbol = asNetworkSymbol('eth');
        const trezorAccount = mockWalletAccount({
            symbol,
            accountType: 'normal',
            descriptor: asAccountDescriptor(accountInfo.descriptor),
            deviceState: trezorWalletState,
        });
        const { createdAccount } = await addWatchOnlyAccount(buildState(symbol, [trezorAccount]), {
            accountInfo,
            symbol,
        });

        expect(createdAccount?.payload.account.deviceState).toBe(PORTFOLIO_TRACKER_DEVICE_STATE);
    });
});
