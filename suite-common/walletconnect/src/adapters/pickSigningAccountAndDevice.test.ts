import { PORTFOLIO_TRACKER_DEVICE_STATE, portfolioTrackerDevice } from '@suite-common/device';
import { asDeviceKey } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { pickSigningAccountAndDevice } from './pickSigningAccountAndDevice';

type MockWalletParams = { id: string; connected: boolean };

const mockWallet = ({ id, connected }: MockWalletParams) => {
    const staticSessionId = `wallet@${id}:0` as const;

    return {
        device: mockSuiteDevice({
            key: asDeviceKey(id),
            id,
            connected,
            state: { staticSessionId },
        }),
        account: mockWalletAccount({
            symbol: asNetworkSymbol('eth'),
            deviceState: staticSessionId,
        }),
    };
};

const disconnected = mockWallet({ id: 'disconnected', connected: false });
const connected = mockWallet({ id: 'connected', connected: true });
const otherConnected = mockWallet({ id: 'otherConnected', connected: true });
const importedAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    deviceState: PORTFOLIO_TRACKER_DEVICE_STATE,
});
const devices = [
    portfolioTrackerDevice,
    disconnected.device,
    connected.device,
    otherConnected.device,
];

describe(pickSigningAccountAndDevice.name, () => {
    it('picks the device of the account, not the selected one', () => {
        expect(
            pickSigningAccountAndDevice(devices, [connected.account], otherConnected.device),
        ).toEqual(connected);
    });

    it('skips a copy of the account imported into the portfolio tracker', () => {
        expect(
            pickSigningAccountAndDevice(
                devices,
                [importedAccount, connected.account],
                portfolioTrackerDevice,
            ),
        ).toEqual(connected);
    });

    it('prefers the selected one of the connected devices with the account', () => {
        expect(
            pickSigningAccountAndDevice(
                devices,
                [disconnected.account, connected.account, otherConnected.account],
                otherConnected.device,
            ),
        ).toEqual(otherConnected);
    });

    it('prefers a connected device over the selected one which is disconnected', () => {
        expect(
            pickSigningAccountAndDevice(
                devices,
                [disconnected.account, connected.account],
                disconnected.device,
            ),
        ).toEqual(connected);
    });

    it('picks a disconnected device when no connected one has the account', () => {
        expect(
            pickSigningAccountAndDevice(devices, [disconnected.account], connected.device),
        ).toEqual(disconnected);
    });

    it('picks nothing when only the portfolio tracker has the account', () => {
        expect(
            pickSigningAccountAndDevice(devices, [importedAccount], connected.device),
        ).toBeUndefined();
    });
});
