import { Translation } from '@suite/intl';
import { type TransactionDisplay } from '@suite-common/wallet-core';
import { Badge } from '@trezor/components';

type TransactionStatusBadgeProps = {
    display: TransactionDisplay;
};

/** Pending, Confirmed, Failed or Suspicious. */
export const TransactionStatusBadge = ({ display }: TransactionStatusBadgeProps) => {
    if (display.isSuspicious) {
        return (
            <Badge intent="critical" data-testid="@north-star/transaction/status">
                <Translation id="TR_NS_TX_SUSPICIOUS" />
            </Badge>
        );
    }

    if (display.kind === 'failed') {
        return (
            <Badge intent="critical" data-testid="@north-star/transaction/status">
                <Translation id="TR_NS_TX_FAILED" />
            </Badge>
        );
    }

    return display.isPending ? (
        <Badge intent="warning" data-testid="@north-star/transaction/status">
            <Translation id="TR_NS_TX_PENDING" />
        </Badge>
    ) : (
        <Badge intent="brand" data-testid="@north-star/transaction/status">
            <Translation id="TR_NS_TX_CONFIRMED" />
        </Badge>
    );
};
