import { FormattedCryptoAmount } from '@suite/amount';
import { injectDesktopAnalytics } from '@suite/analytics';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { events } from '@suite-common/analytics';
import { type WrapTransactionAsset } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { ExchangeInfoNotification } from '@trezor/product-components';

import type { NotificationViewProps } from '#src/components/suite/notifications/Notifications/NotificationGroup/NotificationList/NotificationView';

import type { NotificationRendererProps } from './NotificationRendererProps';
import { useTransactionNotificationIcon } from './useTransactionNotificationIcon';

type WrapInfoRendererProps = Omit<NotificationViewProps, 'messageValues' | 'icon'> &
    (NotificationRendererProps<'tx-wrap'> | NotificationRendererProps<'tx-unwrap'>);

const withFormattedAmount = (asset: WrapTransactionAsset) => ({
    ...asset,
    amount: <FormattedCryptoAmount value={asset.amount} isCompact disableHiddenPlaceholder />,
});

export const WrapInfoRenderer = ({ render: View, ...props }: WrapInfoRendererProps) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const { notification } = props;
    const icon = useTransactionNotificationIcon(notification);
    const { send, receive } = notification.metadata;

    // Pairs with the `sent` report the thunk fires when this toast is dispatched. In-flow steps
    // report on yield/deposit instead, so counting them here would skew the dismissal rate.
    const handleDismiss = () => {
        if (notification.isYieldFlowStep) {
            return;
        }

        analytics.report({
            type:
                notification.type === 'tx-wrap'
                    ? events.yieldWrapEvent.name
                    : events.yieldUnwrapEvent.name,
            payload: {
                type: 'sent',
                action: 'close',
                networkSymbol: notification.symbol,
            },
        });
    };

    return (
        <View
            {...props}
            icon={icon}
            onCancel={handleDismiss}
            message="TOAST_TX_COMPOSED"
            messageValues={{
                content: (
                    <ExchangeInfoNotification
                        data-testid="@toast/tx-wrap"
                        message={<Translation id={props.message} />}
                        send={withFormattedAmount(send)}
                        receive={withFormattedAmount(receive)}
                        renderAmount={(amount, side) => (
                            <HiddenPlaceholder data-testid={`@toast/tx-wrap/${side}-amount`}>
                                {amount}
                            </HiddenPlaceholder>
                        )}
                    />
                ),
            }}
        />
    );
};
