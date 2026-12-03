import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { resolveRouteAccount } from './resolveRouteAccount';

const account = mockWalletAccount({ symbol: asNetworkSymbol('sol'), visible: true });

// Discovery keeps a placeholder for an account whose backend failed, visible with a zero balance.
const failedAccount: Account = {
    ...account,
    failed: true,
    error: 'Backend unreachable',
    errorCode: undefined,
};

describe('resolveRouteAccount', () => {
    it('shows the account discovery loaded', () => {
        expect(
            resolveRouteAccount({ matchedAccount: account, discoveryStatus: 'complete' }),
        ).toEqual({ account, failure: null });
    });

    it('tells an account that failed to load from one that holds nothing', () => {
        expect(
            resolveRouteAccount({ matchedAccount: failedAccount, discoveryStatus: 'progress' }),
        ).toEqual({ failure: { kind: 'account-not-loaded', account: failedAccount } });
    });

    it('counts a hidden account as missing', () => {
        expect(
            resolveRouteAccount({
                matchedAccount: { ...account, visible: false },
                discoveryStatus: 'complete',
            }),
        ).toEqual({ failure: null });
    });

    it('tells a discovery that failed before it created the account', () => {
        expect(resolveRouteAccount({ matchedAccount: null, discoveryStatus: 'failed' })).toEqual({
            failure: { kind: 'discovery-error' },
        });
    });

    it('leaves an account still to come to the page, which waits or says it is missing', () => {
        expect(resolveRouteAccount({ matchedAccount: null, discoveryStatus: 'progress' })).toEqual({
            failure: null,
        });
    });
});
