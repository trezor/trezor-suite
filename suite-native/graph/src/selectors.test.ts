import { type TrezorConnectBackendType, asNetworkSymbol } from '@suite-common/wallet-config';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';

import { selectIsHistoryEnabledAccountByAccountKey } from './selectors';

// Only discovery reports the backend, so the mock leaves it out.
const withBackendType = (account: Account, backendType: TrezorConnectBackendType): Account => ({
    ...account,
    backendType,
});

describe('selectIsHistoryEnabledAccountByAccountKey', () => {
    const buildState = (account: Account): AccountsRootState =>
        ({ wallet: { accounts: [account] } }) as AccountsRootState;

    it('should be false for an account on a direct-RPC backend', () => {
        const account = withBackendType(
            mockWalletAccount({ symbol: asNetworkSymbol('arc') }),
            'evm-rpc',
        );

        expect(selectIsHistoryEnabledAccountByAccountKey(buildState(account), account.key)).toBe(
            false,
        );
    });

    it('should be true for an account on a blockbook backend', () => {
        const account = withBackendType(
            mockWalletAccount({ symbol: asNetworkSymbol('eth') }),
            'blockbook',
        );

        expect(selectIsHistoryEnabledAccountByAccountKey(buildState(account), account.key)).toBe(
            true,
        );
    });
});
