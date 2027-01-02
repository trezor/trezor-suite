import {
    type DeviceRootState,
    PORTFOLIO_TRACKER_DEVICE_ID,
    PORTFOLIO_TRACKER_DEVICE_STATE,
    selectInstacelessUnselectedDevices,
} from '@suite-common/device';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

const createMemoizedSelector = createWeakMapSelector.withTypes<
    AccountsRootState & DeviceRootState
>();

// A Trezor owner adds watch-only accounts to the wallet itself, so the portfolio tracker is offered
// next to a Trezor only while it still holds accounts.
export const selectSwitchableDevices = createMemoizedSelector(
    [selectInstacelessUnselectedDevices, selectAccounts],
    (devices, accounts) => {
        const hasPortfolioTrackerAccounts = accounts.some(
            account => account.deviceState === PORTFOLIO_TRACKER_DEVICE_STATE,
        );

        return returnStableArrayIfEmpty(
            devices.filter(
                device => hasPortfolioTrackerAccounts || device.id !== PORTFOLIO_TRACKER_DEVICE_ID,
            ),
        );
    },
);
