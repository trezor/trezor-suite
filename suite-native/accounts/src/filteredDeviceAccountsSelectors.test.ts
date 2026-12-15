import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { type SuiteSyncAccount, createSuiteSyncAccountId } from '@suite-common/suite-sync-storage';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type TokenAddress } from '@suite-common/tokens';
import { mockGetSupportedNetworks } from '@suite-common/wallet-config/mocks';
import { initialWalletSettingsState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { featureFlagsInitialState } from '@suite-native/feature-flags';
import { appSettingsInitialState } from '@suite-native/settings';
import { type StaticSessionId, asWalletDescriptor } from '@trezor/device-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type NativeAccountsWithNetworksRootState,
    selectFilteredDeviceAccountListRows,
    selectNetworkFilterOptions,
} from './selectors';

const supportedNetworks = mockGetSupportedNetworks();

const SELECTED_WALLET_DESCRIPTOR = asWalletDescriptor('selectedWallet');
const SELECTED_DEVICE_STATIC_SESSION_ID: StaticSessionId = 'selectedWallet@deviceId:0';
const OTHER_WALLET_DESCRIPTOR = asWalletDescriptor('otherWallet');
const OTHER_DEVICE_STATIC_SESSION_ID: StaticSessionId = 'otherWallet@deviceId:0';

const selectedDevice = mockSuiteDevice({
    id: 'selected-device',
    connected: true,
    available: true,
    remember: true,
    state: { staticSessionId: SELECTED_DEVICE_STATIC_SESSION_ID },
});

const btcDefaultAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('btcdefault'),
    deviceState: SELECTED_DEVICE_STATIC_SESSION_ID,
    accountType: 'normal',
    index: 0,
    availableBalance: '0',
});

const btcTaprootAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('btctaproot'),
    deviceState: SELECTED_DEVICE_STATIC_SESSION_ID,
    accountType: 'taproot',
    index: 1,
    availableBalance: '5',
});

const btcSecondDefaultAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('btcseconddefault'),
    deviceState: SELECTED_DEVICE_STATIC_SESSION_ID,
    accountType: 'normal',
    index: 2,
    availableBalance: '3',
});

const ethAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor('ethdefault'),
    deviceState: SELECTED_DEVICE_STATIC_SESSION_ID,
    accountType: 'normal',
    index: 0,
    availableBalance: '10',
});

const USDC_ON_ETH = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as TokenAddress;

// Holds the token but no ether to pay the fee with. It still counts as a send target, the
// same call desktop makes; the shortfall is the compose step's to report.
const ethZeroGasTokenAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor('ethzerogas'),
    deviceState: SELECTED_DEVICE_STATIC_SESSION_ID,
    accountType: 'normal',
    index: 1,
    availableBalance: '0',
    tokens: [mockAccountToken({ contract: USDC_ON_ETH, balance: '100' })],
});

const adaAccount = mockWalletAccount({
    symbol: asNetworkSymbol('ada'),
    descriptor: asAccountDescriptor('adadefault'),
    deviceState: SELECTED_DEVICE_STATIC_SESSION_ID,
    accountType: 'normal',
    index: 0,
    availableBalance: '25',
});

const hiddenLtcAccount = mockWalletAccount({
    symbol: asNetworkSymbol('ltc'),
    descriptor: asAccountDescriptor('ltchidden'),
    deviceState: SELECTED_DEVICE_STATIC_SESSION_ID,
    accountType: 'normal',
    index: 0,
    availableBalance: '15',
    visible: false,
});

const otherDeviceBtcAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('btcotherdevice'),
    deviceState: OTHER_DEVICE_STATIC_SESSION_ID,
    accountType: 'normal',
    index: 0,
    availableBalance: '30',
});

const createSuiteSyncAccount = (account: Account, label: string): SuiteSyncAccount => ({
    id: createSuiteSyncAccountId(account.descriptor, account.symbol),
    accountDescriptor: account.descriptor,
    networkSymbol: account.symbol,
    label,
});

const createSuiteSyncAccountsRecord = (accounts: SuiteSyncAccount[]) =>
    accounts.reduce<Record<SuiteSyncAccount['id'], SuiteSyncAccount>>((acc, account) => {
        acc[account.id] = account;

        return acc;
    }, {});

const createState = (accounts: Account[]): NativeAccountsWithNetworksRootState => ({
    earn: { staking: mockStakingState() },
    networks: mockNetworksState(supportedNetworks),
    device: {
        devices: [selectedDevice],
        buttonRequestsByPath: {},
        selectedDevice,
    },
    wallet: {
        accounts,
        settings: {
            ...initialWalletSettingsState,
            enabledNetworks: [
                asNetworkSymbol('btc'),
                asNetworkSymbol('eth'),
                asNetworkSymbol('ada'),
                asNetworkSymbol('ltc'),
            ],
        },
        fiat: {
            current: {},
            lastWeek: {},
            historic: {},
        },
        transactions: {
            transactions: {},
            phishing: {},
            fetchStatusDetail: {},
        },
    },
    suiteSyncData: {
        wallets: {
            [SELECTED_WALLET_DESCRIPTOR]: {
                wallet: {
                    walletDescriptor: SELECTED_WALLET_DESCRIPTOR,
                    label: null,
                },
                accounts: createSuiteSyncAccountsRecord([
                    createSuiteSyncAccount(btcDefaultAccount, 'Daily spending'),
                    createSuiteSyncAccount(ethAccount, 'Long-term ETH'),
                ]),
                addresses: {},
                outputs: {},
            },
            [OTHER_WALLET_DESCRIPTOR]: {
                wallet: {
                    walletDescriptor: OTHER_WALLET_DESCRIPTOR,
                    label: null,
                },
                accounts: createSuiteSyncAccountsRecord([
                    createSuiteSyncAccount(otherDeviceBtcAccount, 'Other device BTC'),
                ]),
                addresses: {},
                outputs: {},
            },
        },
    },
    tokenDefinitions: {},
    appSettings: appSettingsInitialState,
    featureFlags: featureFlagsInitialState,
});

const stateAccounts = [
    ethAccount,
    hiddenLtcAccount,
    otherDeviceBtcAccount,
    adaAccount,
    btcTaprootAccount,
    btcDefaultAccount,
];

const state = createState(stateAccounts);

describe('selectFilteredDeviceAccountListRows', () => {
    it('returns visible account keys in network and account-type order with group boundaries', () => {
        expect(
            selectFilteredDeviceAccountListRows(
                state,
                '',
                false,
                [],
                undefined,
                selectedDevice.key,
            ),
        ).toEqual([
            { accountKey: btcDefaultAccount.key, isFirst: true, isLast: true },
            { accountKey: btcTaprootAccount.key, isFirst: true, isLast: true },
            { accountKey: ethAccount.key, isFirst: true, isLast: true },
            { accountKey: adaAccount.key, isFirst: true, isLast: true },
        ]);
    });

    it('marks the boundaries of an account-type group containing multiple accounts', () => {
        const stateWithSecondDefaultAccount = createState([
            ...stateAccounts,
            btcSecondDefaultAccount,
        ]);

        expect(
            selectFilteredDeviceAccountListRows(
                stateWithSecondDefaultAccount,
                '',
                false,
                [],
                undefined,
                selectedDevice.key,
            ),
        ).toEqual([
            { accountKey: btcDefaultAccount.key, isFirst: true, isLast: false },
            { accountKey: btcSecondDefaultAccount.key, isFirst: false, isLast: true },
            { accountKey: btcTaprootAccount.key, isFirst: true, isLast: true },
            { accountKey: ethAccount.key, isFirst: true, isLast: true },
            { accountKey: adaAccount.key, isFirst: true, isLast: true },
        ]);
    });

    it('filters using suite sync labels and network names', () => {
        expect(
            selectFilteredDeviceAccountListRows(
                state,
                'daily',
                false,
                [],
                undefined,
                selectedDevice.key,
            ),
        ).toEqual([{ accountKey: btcDefaultAccount.key, isFirst: true, isLast: true }]);
        expect(
            selectFilteredDeviceAccountListRows(
                state,
                'ETHEREUM',
                false,
                [],
                undefined,
                selectedDevice.key,
            ),
        ).toEqual([{ accountKey: ethAccount.key, isFirst: true, isLast: true }]);
    });

    it('keeps only send-available accounts when the send filter is enabled', () => {
        expect(
            selectFilteredDeviceAccountListRows(state, '', true, [], undefined, selectedDevice.key),
        ).toEqual([
            { accountKey: btcTaprootAccount.key, isFirst: true, isLast: true },
            { accountKey: ethAccount.key, isFirst: true, isLast: true },
            { accountKey: adaAccount.key, isFirst: true, isLast: true },
        ]);
    });

    it('keeps the accounts holding the selected token, whatever their native balance', () => {
        const stateWithTokenHolder = createState([...stateAccounts, ethZeroGasTokenAccount]);

        expect(
            selectFilteredDeviceAccountListRows(
                stateWithTokenHolder,
                '',
                true,
                [],
                USDC_ON_ETH,
                selectedDevice.key,
            ),
        ).toEqual([{ accountKey: ethZeroGasTokenAccount.key, isFirst: true, isLast: true }]);
    });

    it('combines network symbol filtering with text search', () => {
        expect(
            selectFilteredDeviceAccountListRows(
                state,
                'daily',
                false,
                [asNetworkSymbol('btc')],
                undefined,
                selectedDevice.key,
            ),
        ).toEqual([{ accountKey: btcDefaultAccount.key, isFirst: true, isLast: true }]);
        expect(
            selectFilteredDeviceAccountListRows(
                state,
                'daily',
                false,
                [asNetworkSymbol('eth')],
                undefined,
                selectedDevice.key,
            ),
        ).toEqual([]);
    });

    it('excludes hidden accounts and accounts of other devices', () => {
        expect(
            selectFilteredDeviceAccountListRows(
                state,
                '',
                false,
                [asNetworkSymbol('ltc')],
                undefined,
                selectedDevice.key,
            ),
        ).toEqual([]);
    });

    it('keeps the complete data array stable when account content changes without structural changes', () => {
        const updatedState = createState(
            stateAccounts.map(account =>
                account.key === ethAccount.key ? { ...account, formattedBalance: '42' } : account,
            ),
        );

        expect(
            selectFilteredDeviceAccountListRows(
                updatedState,
                '',
                false,
                [],
                undefined,
                selectedDevice.key,
            ),
        ).toBe(
            selectFilteredDeviceAccountListRows(
                state,
                '',
                false,
                [],
                undefined,
                selectedDevice.key,
            ),
        );
    });

    it('returns a stable empty array', () => {
        expect(
            selectFilteredDeviceAccountListRows(
                state,
                'missing',
                false,
                [],
                undefined,
                selectedDevice.key,
            ),
        ).toBe(
            selectFilteredDeviceAccountListRows(
                state,
                'still missing',
                false,
                [],
                undefined,
                selectedDevice.key,
            ),
        );
    });
});

describe('selectNetworkFilterOptions', () => {
    it('returns one option per network with the account count', () => {
        expect(selectNetworkFilterOptions(state, 'accounts', selectedDevice.key)).toEqual([
            { symbol: 'btc', accountCount: 2 },
            { symbol: 'eth', accountCount: 1 },
            { symbol: 'ada', accountCount: 1 },
        ]);
    });

    it('returns all networks with the account count', () => {
        expect(selectNetworkFilterOptions(state, 'all', selectedDevice.key)).toEqual([
            { symbol: 'btc', accountCount: 2 },
            { symbol: 'eth', accountCount: 1 },
            { symbol: 'pol', accountCount: undefined },
            { symbol: 'bsc', accountCount: undefined },
            { symbol: 'arb', accountCount: undefined },
            { symbol: 'base', accountCount: undefined },
            { symbol: 'op', accountCount: undefined },
            { symbol: 'rhc', accountCount: undefined },
            { symbol: 'hype', accountCount: undefined },
            { symbol: 'avax', accountCount: undefined },
            { symbol: 'sol', accountCount: undefined },
            { symbol: 'trx', accountCount: undefined },
            { symbol: 'ada', accountCount: 1 },
            { symbol: 'etc', accountCount: undefined },
            { symbol: 'xrp', accountCount: undefined },
            { symbol: 'xlm', accountCount: undefined },
            { symbol: 'ltc', accountCount: undefined },
            { symbol: 'bch', accountCount: undefined },
            { symbol: 'doge', accountCount: undefined },
            { symbol: 'zec', accountCount: undefined },
            { symbol: 'arc', accountCount: undefined },
        ]);
    });

    it('counts only send-available accounts when the send filter is enabled', () => {
        expect(selectNetworkFilterOptions(state, 'send', selectedDevice.key)).toEqual([
            { symbol: 'btc', accountCount: 1 },
            { symbol: 'eth', accountCount: 1 },
            { symbol: 'ada', accountCount: 1 },
        ]);
    });

    it('returns a referentially stable result when unrelated state changes', () => {
        const recreatedState = createState(stateAccounts);

        expect(selectNetworkFilterOptions(recreatedState, 'accounts', selectedDevice.key)).toBe(
            selectNetworkFilterOptions(state, 'accounts', selectedDevice.key),
        );
    });
});
