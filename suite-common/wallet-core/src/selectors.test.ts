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
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { blockchainInitialState } from './blockchain/blockchainReducer';
import {
    selectEnabledSupportedNetworks,
    selectSupportedNetworkByDevice,
} from './device/deviceSelectors';
import {
    type WalletCoreCompoundRootState,
    selectDiscoveryAccountsParam,
    selectRediscoveryReason,
    selectShouldRediscover,
    selectShowRediscoverButton,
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
    selectedDevice?: TrezorDevice;
};

const getState = ({
    accounts = [],
    device = mockDeviceWithPathAndState(),
    discovery,
    enabledNetworks = [solSymbol],
    networks = [solSymbol],
    selectedDevice = device,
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
        selectedDevice,
        buttonRequestsByPath: {},
    },
});

const getSolKnown = (accounts: Account[]) =>
    selectDiscoveryAccountsParam(getState({ accounts }), {
        device: mockDeviceWithPathAndState(),
        deviceState: STATIC_SESSION_ID,
    }).find(coin => coin.symbol === 'sol')?.known;

describe(selectDiscoveryAccountsParam.name, () => {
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

describe(selectShowRediscoverButton.name, () => {
    it('offers a network that only the given device supports, not the selected one', () => {
        const device = mockDeviceWithPathAndState({ firmwareType: FirmwareType.Universal });
        const state = {
            accounts: [mockSolAccount({ symbol: btcSymbol })],
            device,
            enabledNetworks: [btcSymbol, solSymbol],
            networks: [btcSymbol, solSymbol],
            selectedDevice: mockSuiteDevice({
                id: 'bitcoin-only-device-id',
                path: 'bitcoin-only-device-path',
                firmwareType: FirmwareType.BitcoinOnly,
            }),
        };

        expect(selectShowRediscoverButton(getState(state), device)).toBe(true);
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
