import { type TransactionNotificationType } from '@suite-common/toast-notifications';
import {
    ArrowDownIcon,
    ArrowUpIcon,
    ArrowsDownUpIcon,
    CheckCircleIcon,
    FileCodeIcon,
    GhostIcon,
    PiggyBankIcon,
} from '@trezor/icons';

import { getTransactionNotificationIcon } from './transactionNotificationIcons';

describe(getTransactionNotificationIcon.name, () => {
    it.each<[TransactionNotificationType, unknown]>([
        ['tx-received', ArrowDownIcon],
        ['tx-sent', ArrowUpIcon],
        ['raw-tx-sent', ArrowUpIcon],
        ['tx-confirmed', CheckCircleIcon],
        ['tx-staked', PiggyBankIcon],
        ['tx-unstaked', PiggyBankIcon],
        ['tx-claimed', PiggyBankIcon],
        ['tx-withdrawn', PiggyBankIcon],
        ['tx-voted', PiggyBankIcon],
        ['tx-yield-deposit', PiggyBankIcon],
        ['tx-yield-withdraw', PiggyBankIcon],
        ['tx-yield-claim', PiggyBankIcon],
        ['tx-approved', FileCodeIcon],
        ['tx-revoked', FileCodeIcon],
        ['tx-exchange', ArrowsDownUpIcon],
        ['tx-wrap', ArrowsDownUpIcon],
        ['tx-unwrap', ArrowsDownUpIcon],
    ])(
        'falls back to the icon of %s while its transaction is unknown',
        (notificationType, icon) => {
            expect(getTransactionNotificationIcon({ notificationType })).toBe(icon);
        },
    );

    it('shows the icon of the list row once the transaction is known', () => {
        // A deposit to a liquid staking contract is announced as a plain send.
        expect(
            getTransactionNotificationIcon({
                notificationType: 'tx-sent',
                displayIcon: 'piggyBank',
            }),
        ).toBe(PiggyBankIcon);
        expect(
            getTransactionNotificationIcon({
                notificationType: 'tx-received',
                displayIcon: 'ghost',
            }),
        ).toBe(GhostIcon);
    });

    it('keeps the check of a confirmation whatever the transaction is', () => {
        expect(
            getTransactionNotificationIcon({
                notificationType: 'tx-confirmed',
                displayIcon: 'arrowDown',
            }),
        ).toBe(CheckCircleIcon);
    });
});
