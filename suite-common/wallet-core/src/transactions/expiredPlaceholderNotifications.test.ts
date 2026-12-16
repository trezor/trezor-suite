import type { NotificationEntry } from '@suite-common/toast-notifications';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getExpiredPlaceholderNotifications } from './expiredPlaceholderNotifications';

const account = mockWalletAccount({ symbol: asNetworkSymbol('sol') });
const otherAccount = mockWalletAccount({
    symbol: asNetworkSymbol('sol'),
    descriptor: asAccountDescriptor('other'),
});

const transaction = (txid: string, deadline?: number) => ({ txid, deadline });

const sentNotification = (txid: string, descriptor = account.descriptor): NotificationEntry => ({
    context: 'toast',
    id: txid.length,
    seen: true,
    type: 'tx-sent',
    amount: '1',
    descriptor,
    symbol: account.symbol,
    txid,
});

describe('getExpiredPlaceholderNotifications', () => {
    const expired = sentNotification('placeholder');
    const notifications: NotificationEntry[] = [
        expired,
        sentNotification('other-transaction'),
        sentNotification('placeholder', otherAccount.descriptor),
        { context: 'toast', id: 99, seen: true, type: 'copy-to-clipboard' },
    ];

    it('names the sent notification of a placeholder the refresh removed past its deadline', () => {
        expect(
            getExpiredPlaceholderNotifications({
                account,
                removedTransactions: [transaction('placeholder', 1_150)],
                notifications,
            }),
        ).toEqual([expired]);
    });

    it('leaves the notification of a pending transaction the backend reported itself', () => {
        expect(
            getExpiredPlaceholderNotifications({
                account,
                removedTransactions: [transaction('placeholder')],
                notifications,
            }),
        ).toEqual([]);
    });

    it('names nothing when nothing was removed', () => {
        expect(
            getExpiredPlaceholderNotifications({ account, removedTransactions: [], notifications }),
        ).toEqual([]);
    });
});
