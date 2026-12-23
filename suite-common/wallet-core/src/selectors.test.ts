import { mockNetworksState } from '@suite-common/networks/mocks';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import {
    type Account,
    type AccountFailureSpecific,
    type DiscoveryStatus,
} from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { FirmwareType } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { blockchainInitialState } from './blockchain/blockchainReducer';
import {
    selectEnabledSupportedNetworks,
    selectSupportedNetworkByDevice,
} from './device/deviceSelectors';
import {
    type WalletCoreCompoundRootState,
    selectDiscoveryAccountsParam,
    selectEvmAccountMembers,
    selectRediscoveryReason,
    selectShouldRediscover,
} from './selectors';
import { initialWalletSettingsState } from './settings/walletSettingsReducer';

const STATIC_SESSION_ID: `${string}@${string}:${number}` =
    'mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q@ABC123:1';
const DEVICE_PATH = 'device-path';
const solSymbol = asNetworkSymbol('sol');
const btcSymbol = asNetworkSymbol('btc');
const ethSymbol = asNetworkSymbol('eth');

const mockSolAccount = (
    account: Omit<Partial<Account>, 'failed' | 'error'>,
    accountFailure: AccountFailureSpecific = { failed: false },
) =>
    mockWalletAccount(
        {
            symbol: solSymbol,
            deviceState: STATIC_SESSION_ID,
            ...account,
        },
        undefined,
        accountFailure,
    );

const mockDeviceWithPathAndState = (device?: Partial<TrezorDevice>) =>
    mockSuiteDevice({
        path: DEVICE_PATH,
        discovered: true,
        state: { staticSessionId: STATIC_SESSION_ID },
        ...device,
    });

type GetStateOptions = {
    accounts?: Account[];
    device?: TrezorDevice;
    discovery?: DiscoveryStatus;
    enabledNetworks?: NetworkSymbol[];
    networks?: NetworkSymbol[];
};

const getState = ({
    accounts = [],
    device = mockDeviceWithPathAndState(),
    discovery,
    enabledNetworks = [solSymbol],
    networks = [solSymbol],
}: GetStateOptions = {}): WalletCoreCompoundRootState => ({
    networks: mockNetworksState(networks),
    persistentDeviceData: { devices: [] },
    wallet: {
        accounts,
        settings: { ...initialWalletSettingsState, enabledNetworks },
        blockchain: blockchainInitialState,
        discovery: discovery ? { [device.path]: discovery } : {},
    },
    device: {
        devices: [device],
        selectedDevice: device,
        buttonRequestsByPath: {},
    },
});

const getSolKnown = (accounts: Account[]) =>
    selectDiscoveryAccountsParam(getState({ accounts }), STATIC_SESSION_ID).find(
        coin => coin.symbol === 'sol',
    )?.known;

describe(selectDiscoveryAccountsParam.name, () => {
    it('checks a newly enabled chain up to the last visible EVM address, including empty addresses', () => {
        const baseSymbol = asNetworkSymbol('base');
        const networks = [ethSymbol, baseSymbol, btcSymbol];
        const accounts = [0, 1].map(index =>
            mockWalletAccount({
                symbol: ethSymbol,
                deviceState: STATIC_SESSION_ID,
                index,
                visible: true,
                empty: true,
            }),
        );
        const settings = { accounts, networks, enabledNetworks: networks };

        expect(selectDiscoveryAccountsParam(getState(settings), STATIC_SESSION_ID, true)).toEqual([
            {
                symbol: ethSymbol,
                minAddressIndex: { normal: 1, ledger: null, legacy: null },
                known: [
                    { type: 'normal', skip: 2 },
                    { type: 'ledger', skip: 0 },
                    { type: 'legacy', skip: 0 },
                ],
                knownOnly: true,
            },
            { symbol: baseSymbol, minAddressIndex: { normal: 1, ledger: null, legacy: null } },
            { symbol: btcSymbol },
        ]);
    });

    it('groups independently discovered accounts and backfills missing addresses', () => {
        const baseSymbol = asNetworkSymbol('base');
        const networks = [ethSymbol, baseSymbol];
        const descriptor = asAccountDescriptor('0xabc');
        const accounts = [
            mockWalletAccount({
                symbol: ethSymbol,
                descriptor,
                deviceState: STATIC_SESSION_ID,
                index: 0,
                visible: true,
                empty: false,
            }),
            mockWalletAccount({
                symbol: ethSymbol,
                deviceState: STATIC_SESSION_ID,
                index: 1,
                visible: true,
                empty: true,
            }),
            mockWalletAccount({
                symbol: baseSymbol,
                descriptor,
                deviceState: STATIC_SESSION_ID,
                index: 0,
                visible: true,
                empty: true,
            }),
        ];

        const settings = { accounts, networks, enabledNetworks: networks };
        expect(selectEvmAccountMembers(getState(settings), accounts[0]?.key)).toEqual([
            accounts[0],
            accounts[2],
        ]);
        expect(selectRediscoveryReason(getState(settings), mockDeviceWithPathAndState())).toBe(
            'account-update',
        );
    });

    it('resumes shared recovery after an empty address followed by activity on a sibling network', () => {
        const networks = [ethSymbol, asNetworkSymbol('base')];
        // The lookahead found activity at index 2, but the device disconnected before its full read.
        const accounts = networks.flatMap(symbol =>
            [0, 1].map(index =>
                mockWalletAccount({
                    symbol,
                    deviceState: STATIC_SESSION_ID,
                    index,
                    visible: true,
                    empty: index === 1 || symbol !== ethSymbol,
                }),
            ),
        );
        const settings = {
            accounts,
            networks,
            enabledNetworks: networks,
        };

        expect(selectDiscoveryAccountsParam(getState(settings), STATIC_SESSION_ID, false)).toEqual(
            networks.map(symbol => ({
                symbol,
                minAddressIndex: { normal: 1, ledger: null, legacy: null },
                known: [
                    { type: 'normal', skip: 2 },
                    { type: 'ledger', skip: 0 },
                    { type: 'legacy', skip: 0 },
                ],
                knownOnly: false,
            })),
        );
    });

    it('leaves completed EVM discovery untouched when another network is activated', () => {
        const networks = [ethSymbol, asNetworkSymbol('base')];
        const accounts = networks.map(symbol =>
            mockWalletAccount({
                symbol,
                deviceState: STATIC_SESSION_ID,
                index: 0,
                visible: true,
                empty: true,
            }),
        );
        const enabledNetworks = [...networks, btcSymbol];

        expect(
            selectDiscoveryAccountsParam(
                getState({
                    accounts,
                    networks: enabledNetworks,
                    enabledNetworks,
                }),
                STATIC_SESSION_ID,
                true,
            ),
        ).toEqual([
            ...networks.map(symbol => ({ symbol, known: [{ type: 'normal' }], knownOnly: true })),
            { symbol: btcSymbol },
        ]);
    });

    it('still checks every derivation when adding an address before a network has been discovered', () => {
        const networks = [ethSymbol];

        expect(
            selectDiscoveryAccountsParam(
                getState({ networks, enabledNetworks: networks }),
                STATIC_SESSION_ID,
                true,
                { accountType: 'normal', index: 1 },
            ),
        ).toEqual([
            { symbol: ethSymbol, minAddressIndex: { normal: 1, ledger: null, legacy: null } },
        ]);
    });

    it('adds a normal EVM address without starting unrelated derivations or networks', () => {
        const networks = [ethSymbol, btcSymbol];
        const accounts = [
            mockWalletAccount({
                deviceState: STATIC_SESSION_ID,
                symbol: ethSymbol,
                index: 0,
                visible: true,
                empty: true,
            }),
        ];
        expect(
            selectDiscoveryAccountsParam(
                getState({
                    accounts,
                    networks,
                    enabledNetworks: networks,
                }),
                STATIC_SESSION_ID,
                true,
                { accountType: 'normal', index: 1 },
            ),
        ).toEqual([
            {
                symbol: ethSymbol,
                minAddressIndex: { normal: 1 },
                known: [{ type: 'normal', skip: 1 }],
                knownOnly: true,
            },
        ]);
    });

    it('recovers each EVM derivation up to its own last visible address', () => {
        const arc = asNetworkSymbol('arc');
        const networks = [ethSymbol, arc];
        const accounts = [
            mockWalletAccount({ symbol: ethSymbol, deviceState: STATIC_SESSION_ID, index: 3 }),
            mockWalletAccount({
                symbol: arc,
                deviceState: STATIC_SESSION_ID,
                accountType: 'ledger',
                index: 1,
            }),
            mockWalletAccount({
                symbol: ethSymbol,
                deviceState: STATIC_SESSION_ID,
                accountType: 'legacy',
                index: 0,
                visible: false,
                empty: true,
            }),
        ];
        const settings = { accounts, networks, enabledNetworks: networks };

        expect(selectDiscoveryAccountsParam(getState(settings), STATIC_SESSION_ID, false)).toEqual([
            {
                symbol: ethSymbol,
                minAddressIndex: { normal: 3, ledger: 1, legacy: null },
                known: [
                    { type: 'normal', skip: 4 },
                    { type: 'legacy', skip: 0 },
                    { type: 'ledger', skip: 0 },
                ],
                knownOnly: false,
            },
            {
                symbol: arc,
                minAddressIndex: { normal: 3, ledger: 1, legacy: null },
                known: [
                    { type: 'ledger', skip: 2 },
                    { type: 'normal', skip: 0 },
                    { type: 'legacy', skip: 0 },
                ],
                knownOnly: false,
            },
        ]);
    });

    it('checks a previously unsupported path even when its first address is hidden on Ethereum', () => {
        const arc = asNetworkSymbol('arc');
        const networks = [ethSymbol, arc];
        const empty = { deviceState: STATIC_SESSION_ID, index: 0, empty: true };
        const legacy = { ...empty, accountType: 'legacy', visible: false } as const;
        const accounts = [
            ...networks.map(symbol => mockWalletAccount({ ...empty, symbol })),
            mockWalletAccount({ ...legacy, symbol: ethSymbol }),
        ];
        const device = mockDeviceWithPathAndState();
        const settings = { accounts, networks, enabledNetworks: networks, device };

        expect(selectRediscoveryReason(getState(settings), device)).toBe('account-update');
        expect(selectDiscoveryAccountsParam(getState(settings), STATIC_SESSION_ID, true)).toEqual(
            networks.map(symbol => ({
                symbol,
                minAddressIndex: { legacy: null },
                known: [{ type: 'normal' }, { type: 'legacy', skip: 0 }],
                knownOnly: true,
            })),
        );
    });

    it('does not restart discovery after adding an empty address or failing to refresh a known chain', () => {
        const arc = asNetworkSymbol('arc');
        const networks = [ethSymbol, asNetworkSymbol('base'), arc];
        const device = mockDeviceWithPathAndState();
        const reason = (accounts: Account[]) =>
            selectRediscoveryReason(
                getState({ accounts, networks, enabledNetworks: networks, device }),
                device,
            );
        const ledger = {
            deviceState: STATIC_SESSION_ID,
            accountType: 'ledger',
            visible: true,
            empty: true,
            index: 0,
        } as const;
        const added = networks.map(symbol => mockWalletAccount({ ...ledger, symbol }));

        expect(reason(added)).toBeUndefined();

        // A refresh can fail below a used account that was already known on this network.
        const failed = mockWalletAccount({ ...ledger, symbol: arc }, undefined, {
            failed: true,
            error: 'offline',
        });
        const later = mockWalletAccount({ ...ledger, symbol: arc, index: 1, empty: false });
        const healthy = added.filter(account => account.symbol !== arc);
        expect(reason([...healthy, failed])).toBeUndefined();
        expect(reason([...healthy, failed, later])).toBeUndefined();
    });

    it.each(['ledger', 'legacy'] as const)(
        'adds the first empty %s address across supported networks without adding another type',
        accountType => {
            const networks = [ethSymbol, asNetworkSymbol('arc')];
            const enabledNetworks = [...networks, btcSymbol, asNetworkSymbol('tsep')];
            const accounts = networks.map(symbol =>
                mockWalletAccount({
                    symbol,
                    deviceState: STATIC_SESSION_ID,
                    accountType,
                    index: 0,
                    visible: false,
                    empty: true,
                }),
            );

            expect(
                selectDiscoveryAccountsParam(
                    getState({ accounts, networks: enabledNetworks, enabledNetworks }),
                    STATIC_SESSION_ID,
                    true,
                    { accountType, index: 0 },
                ),
            ).toEqual(
                networks.map(symbol => ({
                    symbol,
                    minAddressIndex: { [accountType]: 0 },
                    known: [{ type: accountType, skip: 0 }],
                    knownOnly: true,
                })),
            );
        },
    );

    it('rediscovers from a failed account at the end of the chain', () => {
        expect(
            getSolKnown([mockSolAccount({ empty: true }, { failed: true, error: 'Failed.' })]),
        ).toEqual([{ type: 'normal', skip: 0 }]);
    });

    it('rediscovers from the first failed account even when it sits below other accounts', () => {
        expect(
            getSolKnown([
                mockSolAccount({ index: 0 }),
                mockSolAccount({ index: 1, empty: true }, { failed: true, error: 'Failed.' }),
                mockSolAccount({ index: 2 }),
                mockSolAccount({ index: 3, empty: true, visible: false }),
            ]),
        ).toEqual([{ type: 'normal', skip: 1 }]);
    });

    it('continues discovery after the last used account when nothing failed', () => {
        expect(getSolKnown([mockSolAccount({ index: 0 })])).toEqual([{ type: 'normal', skip: 1 }]);
    });

    it('skips a used account of a single-account type', () => {
        expect(getSolKnown([mockSolAccount({ accountType: 'root', index: 0 })])).toEqual([
            { type: 'root' },
        ]);
    });

    it('skips a completely discovered account type', () => {
        expect(
            getSolKnown([
                mockSolAccount({ index: 0 }),
                mockSolAccount({ index: 1, empty: true, visible: false }),
            ]),
        ).toEqual([{ type: 'normal' }]);
    });

    it('handles each account type independently', () => {
        expect(
            getSolKnown([
                mockSolAccount({ index: 0, empty: true }),
                mockSolAccount(
                    { accountType: 'ledger', index: 0, empty: true },
                    { failed: true, error: 'Failed.' },
                ),
            ]),
        ).toEqual([{ type: 'normal' }, { type: 'ledger', skip: 0 }]);
    });
});

describe(selectShouldRediscover.name, () => {
    it('returns false while discovery is in progress', () => {
        const device = mockDeviceWithPathAndState();

        expect(
            selectShouldRediscover(
                getState({
                    device,
                    discovery: { status: 'progress', total: 1, progress: 0 },
                }),
                device,
            ),
        ).toBe(false);
    });

    it('returns true when the device has no static session id', () => {
        const device = mockDeviceWithPathAndState({ state: undefined });
        expect(selectShouldRediscover(getState({ device }), device)).toBe(true);
    });

    it('returns true when the device is not discovered yet', () => {
        const device = mockDeviceWithPathAndState({ discovered: false });
        expect(selectShouldRediscover(getState({ device }), device)).toBe(true);
    });

    it('returns true when an enabled network has no known accounts yet', () => {
        const device = mockDeviceWithPathAndState();
        expect(selectShouldRediscover(getState({ device }), device)).toBe(true);
    });

    it('returns true when the last known account is used', () => {
        const device = mockDeviceWithPathAndState();
        expect(
            selectShouldRediscover(
                getState({
                    device,
                    accounts: [mockSolAccount({ index: 0, empty: false })],
                }),
                device,
            ),
        ).toBe(true);
    });

    it('returns false when the used account is the only one its type can have', () => {
        const device = mockDeviceWithPathAndState();
        expect(
            selectShouldRediscover(
                getState({
                    device,
                    accounts: [mockSolAccount({ accountType: 'root', index: 0, empty: false })],
                }),
                device,
            ),
        ).toBe(false);
    });

    it('returns false when the account chain is already fully discovered', () => {
        const device = mockDeviceWithPathAndState();
        expect(
            selectShouldRediscover(
                getState({
                    device,
                    accounts: [
                        mockSolAccount({ index: 0, empty: false }),
                        mockSolAccount({ index: 1, empty: true, visible: false }),
                    ],
                }),
                device,
            ),
        ).toBe(false);
    });
});

describe(selectRediscoveryReason.name, () => {
    it('returns device-connect when the device is not discovered yet', () => {
        const device = mockDeviceWithPathAndState({ discovered: false });
        expect(selectRediscoveryReason(getState({ device }), device)).toBe('device-connect');
    });

    it('returns coin-toggle when an enabled network has no known accounts yet', () => {
        const device = mockDeviceWithPathAndState();
        expect(
            selectRediscoveryReason(
                getState({
                    device,
                    accounts: [mockSolAccount({ index: 0, empty: false })],
                    enabledNetworks: [solSymbol, btcSymbol],
                    networks: [solSymbol, btcSymbol],
                }),
                device,
            ),
        ).toBe('coin-toggle');
    });

    it('returns account-update when the last known account is used', () => {
        const device = mockDeviceWithPathAndState();
        expect(
            selectRediscoveryReason(
                getState({
                    device,
                    accounts: [mockSolAccount({ index: 0, empty: false })],
                }),
                device,
            ),
        ).toBe('account-update');
    });
});

describe(selectEnabledSupportedNetworks.name, () => {
    const networks = [btcSymbol, ethSymbol, solSymbol];

    it('keeps the enabled networks a universal device supports', () => {
        expect(
            selectEnabledSupportedNetworks(
                getState({
                    device: mockDeviceWithPathAndState({ firmwareType: FirmwareType.Universal }),
                    enabledNetworks: [ethSymbol, btcSymbol],
                    networks,
                }),
            ),
        ).toEqual([ethSymbol, btcSymbol]);
    });

    it('drops an enabled network a bitcoin-only device cannot use', () => {
        expect(
            selectEnabledSupportedNetworks(
                getState({
                    device: mockDeviceWithPathAndState({ firmwareType: FirmwareType.BitcoinOnly }),
                    enabledNetworks: [ethSymbol, btcSymbol],
                    networks,
                }),
            ),
        ).toEqual([btcSymbol]);
    });

    it('drops an enabled network the firmware reports no capability for', () => {
        expect(
            selectEnabledSupportedNetworks(
                getState({
                    device: mockDeviceWithPathAndState({
                        firmwareType: FirmwareType.Universal,
                        unavailableCapabilities: { sol: 'no-capability' },
                    }),
                    enabledNetworks: [solSymbol, btcSymbol],
                    networks,
                }),
            ),
        ).toEqual([btcSymbol]);
    });
});

describe(selectSupportedNetworkByDevice.name, () => {
    const networks = ['btc', 'test', 'regtest', 'eth', 'arc'].map(asNetworkSymbol);

    it('keeps only bitcoin networks for a bitcoin-only device saved before a network was added', () => {
        const device = mockSuiteDevice({
            firmwareType: FirmwareType.BitcoinOnly,
            unavailableCapabilities: { eth: 'no-capability' },
        });

        expect(selectSupportedNetworkByDevice(device, networks)).toEqual([
            'btc',
            'test',
            'regtest',
        ]);
    });

    it('trusts the capability map for a universal device', () => {
        const device = mockSuiteDevice({
            firmwareType: FirmwareType.Universal,
            unavailableCapabilities: { eth: 'no-capability' },
        });

        expect(selectSupportedNetworkByDevice(device, networks)).toEqual([
            'btc',
            'test',
            'regtest',
            'arc',
        ]);
    });
});
