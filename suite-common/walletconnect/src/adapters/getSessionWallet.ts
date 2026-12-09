import {
    type DeviceRootState,
    isSameWallet,
    selectDevices,
    selectSelectedDevice,
} from '@suite-common/device';
import {
    type AccountsRootState,
    getAccountsByDeviceState,
    selectAccounts,
} from '@suite-common/wallet-core';

import { type WalletConnectSession } from '../walletConnectTypes';

/**
 * The wallet a session signs with, and its accounts. A session offers the accounts of the wallet
 * selected when it was approved or its account was last switched, which is the wallet of its last
 * account. That wallet may have another instance since, after it was added again. A session
 * without a last account signs with the selected wallet.
 */
export const getSessionWallet = (
    state: AccountsRootState & DeviceRootState,
    { lastAccount }: WalletConnectSession,
) => {
    const accounts = selectAccounts(state);
    if (!lastAccount) return { device: selectSelectedDevice(state), accounts };

    const device = selectDevices(state).find(
        ({ state: walletState }) =>
            !!walletState?.staticSessionId &&
            isSameWallet(walletState.staticSessionId, lastAccount.deviceState),
    );
    const deviceState = device?.state?.staticSessionId;

    return {
        device,
        accounts: deviceState ? getAccountsByDeviceState(accounts, deviceState) : [],
    };
};
