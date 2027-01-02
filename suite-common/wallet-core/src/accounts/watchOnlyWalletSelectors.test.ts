import {
    type DeviceRootState,
    deviceInitialState,
    portfolioTrackerDevice,
} from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';

import { selectIsWatchOnlyAccountTheOnlyOneToAdd } from './watchOnlyWalletSelectors';
import { type WalletSettingsRootState } from '../settings/walletSettingsReducer';

const buildState = (
    selectedDevice: TrezorDevice | undefined,
    areWatchOnlyAccountsEnabled: boolean,
) =>
    ({
        device: { ...deviceInitialState, selectedDevice },
        wallet: { settings: { areWatchOnlyAccountsEnabled } },
    }) as DeviceRootState & WalletSettingsRootState;

describe('selectIsWatchOnlyAccountTheOnlyOneToAdd', () => {
    it.each([
        {
            wallet: 'the watch-only wallet, whatever the setting',
            selectedDevice: portfolioTrackerDevice,
            areWatchOnlyAccountsEnabled: false,
            expected: true,
        },
        {
            wallet: 'a disconnected Trezor wallet with watch-only accounts on',
            selectedDevice: mockSuiteDevice({ connected: false }),
            areWatchOnlyAccountsEnabled: true,
            expected: true,
        },
        {
            wallet: 'a disconnected Trezor wallet with watch-only accounts off',
            selectedDevice: mockSuiteDevice({ connected: false }),
            areWatchOnlyAccountsEnabled: false,
            expected: false,
        },
        {
            wallet: 'a connected Trezor wallet, which can add an account of its own',
            selectedDevice: mockSuiteDevice({ connected: true }),
            areWatchOnlyAccountsEnabled: true,
            expected: false,
        },
        {
            wallet: 'no wallet',
            selectedDevice: undefined,
            areWatchOnlyAccountsEnabled: true,
            expected: false,
        },
    ])('is $expected in $wallet', ({ selectedDevice, areWatchOnlyAccountsEnabled, expected }) => {
        expect(
            selectIsWatchOnlyAccountTheOnlyOneToAdd(
                buildState(selectedDevice, areWatchOnlyAccountsEnabled),
            ),
        ).toBe(expected);
    });
});
