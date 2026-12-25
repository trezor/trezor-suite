import { type TranslationKey } from '@suite/intl';
import { type EarnTransactionStage } from '@suite-common/toast-notifications';
import { type EarnTransactionToastType } from '@suite-common/wallet-core';
import { PiggyBankIcon } from '@trezor/icons';

import type { NotificationRendererProps } from './NotificationRendererProps';
import { TransactionRenderer } from './TransactionRenderer';

type EarnTransactionRendererProps = NotificationRendererProps<EarnTransactionToastType>;

const messages = {
    pending: 'TOAST_TX_EARN_PENDING',
    'sped-up': 'TOAST_TX_EARN_SPED_UP',
    confirmed: 'TOAST_TX_EARN_CONFIRMED',
} as const satisfies Record<EarnTransactionStage, TranslationKey>;

export const EarnTransactionRenderer = ({ render, notification }: EarnTransactionRendererProps) => (
    <TransactionRenderer
        render={render}
        notification={notification}
        icon={PiggyBankIcon}
        variant={notification.stage === 'confirmed' ? 'success' : 'warning'}
        message={messages[notification.stage]}
        messageValues={{}}
    />
);
