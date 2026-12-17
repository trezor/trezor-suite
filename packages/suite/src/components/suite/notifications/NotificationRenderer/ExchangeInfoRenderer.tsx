import { AccountLabeling } from '@suite/account';
import { FormattedCryptoAmount } from '@suite/amount';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { useTradingCoinSymbol } from '@suite-common/trading';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { ExchangeInfoNotification } from '@trezor/product-components';

import type { NotificationViewProps } from '#src/components/suite/notifications/Notifications/NotificationGroup/NotificationList/NotificationView';
import { useSelector } from '#src/hooks/suite/useSelector';

import type { NotificationRendererProps } from './NotificationRendererProps';
import { useTransactionNotificationIcon } from './useTransactionNotificationIcon';

type ExchangeInfoRendererProps = Omit<NotificationViewProps, 'messageValues' | 'icon'> &
    NotificationRendererProps<'tx-exchange'>;

export const ExchangeInfoRenderer = ({ render: View, ...props }: ExchangeInfoRendererProps) => {
    const { send, receive } = props.notification.metadata;

    const sendSymbol = useTradingCoinSymbol(send.cryptoId);
    const receiveSymbol = useTradingCoinSymbol(receive.cryptoId);

    const sendAccount = useSelector(state => selectAccountByKey(state, send.accountKey));
    const receiveAccount = useSelector(state => selectAccountByKey(state, receive.accountKey));
    const icon = useTransactionNotificationIcon(props.notification);

    return (
        <View
            {...props}
            icon={icon}
            message="TOAST_TX_COMPOSED"
            messageValues={{
                content: (
                    <ExchangeInfoNotification
                        data-testid="@toast/tx-exchange"
                        message={
                            <Translation
                                id={props.message}
                                values={{
                                    sendAccount: sendAccount && (
                                        <AccountLabeling
                                            account={sendAccount}
                                            showAccountTypeBadge
                                            accountTypeBadgeSize="small"
                                            accountLabelRowProps={{
                                                display: 'inline-flex',
                                                gap: 4,
                                                padding: { left: 4, right: 4 },
                                                'data-testid': '@toast/tx-exchange/send-account',
                                            }}
                                        />
                                    ),
                                    receiveAccount: receiveAccount && (
                                        <AccountLabeling
                                            account={receiveAccount}
                                            showAccountTypeBadge
                                            accountTypeBadgeSize="small"
                                            accountLabelRowProps={{
                                                display: 'inline-flex',
                                                gap: 4,
                                                padding: { left: 4, right: 4 },
                                                'data-testid': '@toast/tx-exchange/receive-account',
                                            }}
                                        />
                                    ),
                                }}
                            />
                        }
                        send={{
                            ...send,
                            displaySymbol: sendSymbol || send.symbol,
                        }}
                        receive={{
                            ...receive,
                            displaySymbol: receiveSymbol || receive.symbol,
                        }}
                        renderAmount={(amount, side) => (
                            <HiddenPlaceholder data-testid={`@toast/tx-exchange/${side}-amount`}>
                                {/* No symbol: ExchangeAmountWithSymbol renders the ticker itself. */}
                                <FormattedCryptoAmount
                                    value={String(amount)}
                                    contractAddress={
                                        (side === 'send' ? send : receive).contractAddress
                                    }
                                    isCompact
                                    disableHiddenPlaceholder
                                />
                            </HiddenPlaceholder>
                        )}
                    />
                ),
            }}
        />
    );
};
