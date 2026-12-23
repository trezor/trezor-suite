import type { DeviceRootState } from '@suite-common/device';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import type { Account } from '@suite-common/wallet-types';

import type { AccountsRootState } from '../src/accounts/accountsReducer';
import type { TransactionsRootState } from '../src/transactions/transactionsReducerTypes';

type MockDeviceAccountsRootStateParams = {
    accounts: Account[];
};

// The accounts with the connected device that holds the first of them.
export const mockDeviceAccountsRootState = ({
    accounts,
}: MockDeviceAccountsRootStateParams): AccountsRootState &
    TransactionsRootState &
    DeviceRootState => {
    const device = mockSuiteDevice({
        state: { staticSessionId: accounts[0]?.deviceState },
        connected: true,
        available: true,
    });

    return {
        wallet: {
            accounts,
            transactions: { transactions: {}, phishing: {}, fetchStatusDetail: {} },
        },
        device: { devices: [device], selectedDevice: device, buttonRequestsByPath: {} },
    };
};
