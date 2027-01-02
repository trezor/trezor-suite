import { type ReactNode } from 'react';

import { Column, Row, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { TransactionAmount } from './TransactionAmount';
import { TransactionIcon } from './TransactionIcon';
import {
    type TransactionNotificationToken,
    type TransactionNotificationType,
} from './notificationsTypes';

export type TransactionNotificationProps = {
    message: ReactNode;
    amount?: ReactNode;
    notificationType: TransactionNotificationType;
    symbol: NetworkSymbol;
    token?: TransactionNotificationToken;
    isInfiniteApproval?: boolean;
    unlimitedApprovalLabel?: ReactNode;
    renderAmount?: (amount: ReactNode) => ReactNode;
    'data-testid'?: string;
};

export const TransactionNotification = ({
    message,
    amount,
    notificationType,
    symbol,
    token,
    isInfiniteApproval,
    unlimitedApprovalLabel,
    renderAmount,
    'data-testid': dataTestId,
}: TransactionNotificationProps) => (
    <Column gap={4}>
        <Text typographyStyle="body-md-strong" data-testid={dataTestId && `${dataTestId}/message`}>
            {message}
        </Text>
        {amount && (
            <Row gap={8} alignItems="center">
                <TransactionIcon
                    notificationType={notificationType}
                    symbol={symbol}
                    token={token}
                />
                <TransactionAmount
                    amount={amount}
                    notificationType={notificationType}
                    symbol={symbol}
                    token={token}
                    isInfiniteApproval={isInfiniteApproval}
                    unlimitedApprovalLabel={unlimitedApprovalLabel}
                    renderAmount={renderAmount}
                />
            </Row>
        )}
    </Column>
);
