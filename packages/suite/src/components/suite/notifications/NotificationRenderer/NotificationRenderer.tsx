import { type JSX } from 'react';

import { type ErrorCode } from 'invity-api';

import { WALLET_MISMATCH_ERROR_CODE } from '@suite/device';
import { type ExtendedMessageDescriptor, Translation, useTranslation } from '@suite/intl';
import { TRADING_ERROR_MESSAGE } from '@suite/trading';
import { AUTH_DEVICE, type NotificationEntry } from '@suite-common/toast-notifications';
import { getTradingErrorDisplay } from '@suite-common/trading';
import { DEVICE } from '@trezor/connect';
import { ERRORS } from '@trezor/connect-common';
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, GearIcon, TorBrowserIcon } from '@trezor/icons';
import { exhaustive } from '@trezor/type-utils';

import { ActionRenderer } from './ActionRenderer';
import { AutoEjectRenderer } from './AutoEjectRenderer';
import { CoinProtocolRenderer } from './CoinProtocolRenderer';
import { EarnTransactionRenderer } from './EarnTransactionRenderer';
import { ExchangeInfoRenderer } from './ExchangeInfoRenderer';
import { type NotificationRendererProps } from './NotificationRendererProps';
import { TransactionRenderer } from './TransactionRenderer';
import { WrapInfoRenderer } from './WrapInfoRenderer';
import { type NotificationViewProps } from '../Notifications/NotificationGroup/NotificationList/NotificationView';

type RenderConfig = {
    variant: NotificationViewProps['variant'];
    message: ExtendedMessageDescriptor['id'];
    values?: ExtendedMessageDescriptor['values'];
    icon?: NotificationViewProps['icon'];
};

// Connect uses the default Device_InvalidState message only for a passphrase that does not match the wallet.
const getErrorValue = (error: string) => {
    if (error === 'TR_STAKE_TX_PREPARATION_FAILED') {
        return <Translation id="TR_STAKE_TX_PREPARATION_FAILED" />;
    }

    if (error === ERRORS.ERROR_CODES.Device_InvalidState) {
        return <Translation id="TOAST_PASSPHRASE_MISMATCH_ERROR" />;
    }

    if (error === WALLET_MISMATCH_ERROR_CODE) {
        return <Translation id="TR_DEVICE_WALLET_MISMATCH" />;
    }

    return error;
};

/**
 * Renders a notification with the provided configuration.
 *
 * Abstracts common notification rendering logic by accepting a View component,
 * a notification instance, and render configuration (variant, message, icon, etc).
 * Generic over the notification type to ensure type-safe access to notification properties.
 *
 * @param View - React component for displaying the notification (currenty: ToastNotificationView, NotificationView)
 * @param notification - Notification instance with specific type and data
 * @param config - Notification configuration (variant, message ID, translation values, icon)
 * @returns JSX element of the notification
 */
const renderNotificationView = <T extends NotificationEntry['type']>(
    View: NotificationRendererProps<T>['render'],
    notification: NotificationRendererProps<T>['notification'],
    { variant, message, values, icon }: RenderConfig,
) => (
    <View
        notification={notification}
        variant={variant}
        icon={icon}
        message={message}
        messageValues={values}
    />
);

export const NotificationRenderer = ({
    notification,
    render,
}: NotificationRendererProps): JSX.Element => {
    const { translationString } = useTranslation();

    const { type } = notification;

    switch (type) {
        case 'acquire-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_ACQUIRE_ERROR',
                values: { error: notification.error },
            });

        case 'discovery-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_DISCOVERY_ERROR',
                values: { error: getErrorValue(notification.error) },
            });

        case 'account-added':
            return renderNotificationView(render, notification, {
                variant: 'transparent',
                message: 'TOAST_ACCOUNT_ADDED',
                values: { networkName: notification.networkName },
            });

        case 'accounts-discovered':
            return renderNotificationView(render, notification, {
                variant: 'transparent',
                message: 'TOAST_ACCOUNTS_DISCOVERED',
                values: {
                    count: notification.count,
                    networkName: notification.networkName,
                },
            });

        case 'backup-failed':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_BACKUP_FAILED',
                values: { error: notification.error },
            });

        case 'backup-success':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TOAST_BACKUP_SUCCESS',
                icon: GearIcon,
            });

        case 'settings-applied':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TOAST_SETTINGS_APPLIED',
                icon: GearIcon,
            });

        case 'pin-changed':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TOAST_PIN_CHANGED',
                icon: GearIcon,
            });

        case 'wipe-code-changed':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TOAST_WIPE_CODE_CHANGED',
                icon: GearIcon,
            });

        case 'wipe-code-removed':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TOAST_WIPE_CODE_REMOVED',
                icon: GearIcon,
            });

        case 'device-wiped':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TOAST_DEVICE_WIPED',
                icon: GearIcon,
            });

        case 'device-forgotten':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_DEVICE_HAS_BEEN_FORGOTTEN',
                icon: CheckIcon,
            });

        case 'copy-to-clipboard':
            return renderNotificationView(render, notification, {
                variant: 'transparent',
                message: 'TOAST_COPY_TO_CLIPBOARD',
                icon: CheckIcon,
            });

        case 'raw-tx-sent':
            return (
                <TransactionRenderer
                    render={render}
                    notification={notification}
                    icon={ArrowUpIcon}
                    variant="warning"
                    message="TOAST_TX_SENT"
                    messageValues={{
                        account: notification.descriptor,
                    }}
                />
            );

        case 'cardano-delegate-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TR_ERROR_CARDANO_DELEGATE',
                values: { error: getErrorValue(notification.error) },
            });

        case 'cardano-withdrawal-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TR_ERROR_CARDANO_WITHDRAWAL',
                values: { error: getErrorValue(notification.error) },
            });

        case 'broadcast-tx-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_BROADCAST_TX_ERROR',
                values: { error: notification.error },
            });

        case 'sign-tx-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_SIGN_TX_ERROR',
                values: { error: getErrorValue(notification.error) },
            });

        case 'verify-address-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_VERIFY_ADDRESS_ERROR',
                values: { error: getErrorValue(notification.error) },
            });

        case 'verify-xpub-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_VERIFY_XPUB_ERROR',
                values: { error: getErrorValue(notification.error) },
            });

        case 'sign-message-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_SIGN_MESSAGE_ERROR',
                values: { error: getErrorValue(notification.error) },
            });

        case 'verify-message-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_VERIFY_MESSAGE_ERROR',
                values: { error: getErrorValue(notification.error) },
            });

        case 'sign-message-success':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TOAST_SIGN_MESSAGE_SUCCESS',
            });

        case 'verify-message-success':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TOAST_VERIFY_MESSAGE_SUCCESS',
            });

        case 'verify-message-cancelled':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TR_VERIFICATION_CANCELED',
            });

        case 'error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_GENERIC_ERROR',
                values: { error: getErrorValue(notification.error) },
            });

        case 'trading-error': {
            const display = getTradingErrorDisplay(notification);
            const entry =
                TRADING_ERROR_MESSAGE[notification.errorCode as ErrorCode] ??
                TRADING_ERROR_MESSAGE.unknown;

            if (display.kind === 'detailed' && entry.detailed) {
                return renderNotificationView(render, notification, {
                    variant: 'error',
                    message: entry.detailed,
                    values: display.values,
                });
            }

            if (display.kind === 'base' && display.message) {
                return renderNotificationView(render, notification, {
                    variant: 'error',
                    message: 'TR_TRADING_ERROR_WITH_PARTNER_MESSAGE',
                    values: {
                        base: translationString(entry.base),
                        partnerMessage: display.message,
                    },
                });
            }

            return renderNotificationView(render, notification, {
                variant: 'error',
                message: entry.base,
            });
        }

        case 'cannot-open-bluetooth-settings-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TR_BLUETOOTH_CANNOT_OPEN_BLUETOOTH_SETTINGS_REMOVE_DEVICE',
                values: { error: notification.error },
            });

        case 'clear-storage':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_STORAGE_CLEARED',
            });

        case 'firmware-authenticity-check-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: notification.translationKey,
                values: { error: notification.error },
            });

        case 'device-authenticity-success':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_DEVICE_AUTHENTICITY_SUCCESS',
            });

        case 'device-authenticity-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TR_DEVICE_AUTHENTICITY_ERROR',
                values: { error: notification.error },
            });

        case 'metadata-not-found-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'METADATA_PROVIDER_NOT_FOUND_ERROR',
                values: { error: notification.error },
            });

        case 'metadata-auth-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'METADATA_PROVIDER_AUTH_ERROR',
                values: { error: notification.error },
            });

        case 'metadata-unexpected-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'METADATA_PROVIDER_UNEXPECTED_ERROR',
                values: { error: notification.error },
            });

        case 'estimated-fee-error':
            return renderNotificationView(render, notification, {
                variant: 'info',
                message: 'TOAST_ESTIMATED_FEE_ERROR',
            });

        case 'auto-updater-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_AUTO_UPDATER_ERROR',
                values: { state: notification.state },
            });

        case 'auto-updater-no-new':
            return renderNotificationView(render, notification, {
                variant: 'transparent',
                message: 'TOAST_AUTO_UPDATER_NO_NEW',
            });

        case 'auto-updater-new-version-first-run':
            return renderNotificationView(render, notification, {
                variant: 'info',
                message: 'TOAST_AUTO_UPDATER_NEW_VERSION_FIRST_RUN',
                values: { version: notification.version },
            });

        case 'auto-updater-os-not-supported':
            return renderNotificationView(render, notification, {
                variant: 'warning',
                message: 'TOAST_AUTO_UPDATER_OS_NOT_SUPPORTED',
                values: { version: notification.version },
            });

        case 'add-token-success':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_ADD_TOKEN_TOAST_SUCCESS',
            });

        case 'activate-token-success':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_ACTIVATE_TOKEN_TOAST_SUCCESS',
            });

        case 'deactivate-token-success':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_DEACTIVATE_TOKEN_TOAST_SUCCESS',
            });

        case 'auto-eject-settings':
            return <AutoEjectRenderer render={render} notification={notification} />;

        case 'user-feedback-send-success':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_GUIDE_FEEDBACK_SENT',
            });

        case 'user-feedback-send-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TR_GUIDE_FEEDBACK_ERROR',
                values: { error: notification.error },
            });

        case 'qr-incorrect-address':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_QR_INCORRECT_ADDRESS',
                values: { error: notification.error },
            });

        case 'qr-incorrect-coin-scheme-protocol':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_QR_INCORRECT_COIN_SCHEME_PROTOCOL',
                values: { coin: notification.coin },
            });

        case 'qr-unknown-scheme-protocol':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TOAST_QR_UNKNOWN_SCHEME_PROTOCOL',
                values: {
                    scheme: notification.scheme,
                    error: notification.error,
                },
            });

        case 'tor-toggle-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: notification.error,
                values: { error: notification.error },
            });

        case 'tor-is-slow':
            return renderNotificationView(render, notification, {
                variant: 'info',
                message: 'TR_TOR_IS_SLOW_MESSAGE',
                icon: TorBrowserIcon,
                values: { br: () => <br /> },
            });

        case 'coin-scheme-protocol':
            return <CoinProtocolRenderer render={render} notification={notification} />;

        case 'suite-sync-keys-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'SUITE_SYNC_KEY_RETRIEVAL_FAILED',
                values: { error: notification.error },
            });

        case 'suite-sync-enabled':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_SUITE_SYNC_ENABLED_SUCCESS',
                icon: CheckIcon,
            });

        case 'tx-received':
            return (
                <TransactionRenderer
                    render={render}
                    notification={notification}
                    icon={ArrowDownIcon}
                    variant="info"
                    message="TOAST_TX_RECEIVED"
                    messageValues={{
                        account: notification.descriptor,
                    }}
                />
            );

        case 'tx-revoked':
            return (
                <TransactionRenderer
                    render={render}
                    notification={notification}
                    icon={ArrowUpIcon}
                    variant="warning"
                    message="TOAST_TX_REVOKED"
                    messageValues={{
                        tokenSymbol: notification.token.symbol,
                    }}
                />
            );

        case 'tx-approved':
            return (
                <TransactionRenderer
                    render={render}
                    notification={notification}
                    icon={ArrowUpIcon}
                    variant="warning"
                    message="TOAST_TX_APPROVED"
                    messageValues={{
                        tokenSymbol: notification.token.symbol,
                    }}
                />
            );

        case 'tx-exchange':
            return (
                <ExchangeInfoRenderer
                    render={render}
                    notification={notification}
                    icon={ArrowUpIcon}
                    variant="warning"
                    message="TOAST_TX_EXCHANGE_BROADCASTED"
                />
            );

        case 'tx-wrap':
            return (
                <WrapInfoRenderer
                    render={render}
                    notification={notification}
                    icon={ArrowUpIcon}
                    variant="success"
                    message="TOAST_TX_WRAP_BROADCASTED"
                />
            );

        case 'tx-unwrap':
            return (
                <WrapInfoRenderer
                    render={render}
                    notification={notification}
                    icon={ArrowUpIcon}
                    variant="success"
                    message="TOAST_TX_UNWRAP_BROADCASTED"
                />
            );

        case 'tx-sent':
            return (
                <TransactionRenderer
                    render={render}
                    notification={notification}
                    icon={ArrowUpIcon}
                    variant="warning"
                    message="TOAST_TX_SENT"
                    messageValues={{
                        account: notification.descriptor,
                    }}
                />
            );

        case 'tx-failed':
            return (
                <TransactionRenderer
                    render={render}
                    notification={notification}
                    variant="error"
                    message="TOAST_TX_FAILED"
                    messageValues={{
                        account: notification.descriptor,
                    }}
                />
            );

        case 'tx-confirmed':
            return (
                <TransactionRenderer
                    render={render}
                    notification={notification}
                    variant="info"
                    message="TOAST_TX_CONFIRMED"
                    messageValues={{
                        account: notification.descriptor,
                    }}
                />
            );

        case 'coinjoin-interrupted':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TR_COINJOIN_INTERRUPTED_ERROR',
                values: { error: notification.error },
            });

        // Events:
        case AUTH_DEVICE:
            return renderNotificationView(render, notification, {
                variant: 'info',
                message: 'EVENT_WALLET_CREATED',
            });

        case DEVICE.CONNECT:
            return (
                <ActionRenderer
                    render={render}
                    notification={notification}
                    variant="info"
                    message="EVENT_DEVICE_CONNECT"
                    messageValues={{
                        label: notification.device.features?.label || notification.device.name,
                    }}
                />
            );

        case DEVICE.CONNECT_UNACQUIRED:
            return (
                <ActionRenderer
                    render={render}
                    notification={notification}
                    variant="warning"
                    message="EVENT_DEVICE_CONNECT_UNACQUIRED"
                    messageValues={{ label: <Translation id="TR_UNACQUIRED" /> }}
                />
            );

        case 'tx-staked':
            return (
                <EarnTransactionRenderer
                    render={render}
                    notification={notification}
                    messages={{
                        pending: 'TOAST_TX_STAKE_PENDING',
                        'sped-up': 'TOAST_TX_STAKE_SPED_UP',
                        confirmed: 'TOAST_TX_STAKE_CONFIRMED',
                    }}
                />
            );

        case 'tx-unstaked':
            return (
                <EarnTransactionRenderer
                    render={render}
                    notification={notification}
                    messages={{
                        pending: 'TOAST_TX_UNSTAKE_PENDING',
                        'sped-up': 'TOAST_TX_UNSTAKE_SPED_UP',
                        confirmed: 'TOAST_TX_UNSTAKE_CONFIRMED',
                    }}
                />
            );

        case 'tx-claimed':
            return (
                <EarnTransactionRenderer
                    render={render}
                    notification={notification}
                    messages={{
                        pending: 'TOAST_TX_CLAIM_PENDING',
                        'sped-up': 'TOAST_TX_CLAIM_SPED_UP',
                        confirmed: 'TOAST_TX_CLAIM_CONFIRMED',
                    }}
                />
            );

        case 'tx-withdrawn':
            return (
                <EarnTransactionRenderer
                    render={render}
                    notification={notification}
                    messages={{
                        pending: 'TOAST_TX_WITHDRAW_PENDING',
                        'sped-up': 'TOAST_TX_WITHDRAW_SPED_UP',
                        confirmed: 'TOAST_TX_WITHDRAW_CONFIRMED',
                    }}
                />
            );

        case 'tx-voted':
            return (
                <EarnTransactionRenderer
                    render={render}
                    notification={notification}
                    messages={{
                        pending: 'TOAST_TX_VOTE_PENDING',
                        'sped-up': 'TOAST_TX_VOTE_SPED_UP',
                        confirmed: 'TOAST_TX_VOTE_CONFIRMED',
                    }}
                />
            );

        case 'tx-yield-deposit':
            return (
                <EarnTransactionRenderer
                    render={render}
                    notification={notification}
                    messages={{
                        pending: 'TOAST_TX_DEPOSIT_PENDING',
                        'sped-up': 'TOAST_TX_DEPOSIT_SPED_UP',
                        confirmed: 'TOAST_TX_DEPOSIT_CONFIRMED',
                    }}
                />
            );

        case 'tx-yield-withdraw':
            return (
                <EarnTransactionRenderer
                    render={render}
                    notification={notification}
                    messages={{
                        pending: 'TOAST_TX_WITHDRAW_PENDING',
                        'sped-up': 'TOAST_TX_WITHDRAW_SPED_UP',
                        confirmed: 'TOAST_TX_WITHDRAW_CONFIRMED',
                    }}
                />
            );

        case 'tx-yield-claim':
            return (
                <EarnTransactionRenderer
                    render={render}
                    notification={notification}
                    messages={{
                        pending: 'TOAST_TX_YIELD_CLAIM_PENDING',
                        'sped-up': 'TOAST_TX_YIELD_CLAIM_SPED_UP',
                        confirmed: 'TOAST_TX_YIELD_CLAIM_CONFIRMED',
                    }}
                />
            );

        case 'firmware-language-changed':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_FIRMWARE_LANGUAGE_CHANGED',
            });

        case 'firmware-language-fetch-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TR_FIRMWARE_LANGUAGE_FETCH_ERROR',
                values: { error: notification.error },
            });

        case 'not-enough-funds-error':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TR_NOT_ENOUGH_FUNDS',
                values: { error: notification.error },
            });

        case 'could-not-parse-csv':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TR_COULD_NOT_PARSE',
                values: { error: notification.error },
            });

        case 'thp-credentials-reset':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_THP_RESET_CREDENTIALS_SUCCESS',
            });

        case 'sign-transaction-timeout':
            return renderNotificationView(render, notification, {
                variant: 'error',
                message: 'TR_SIGN_TRANSACTION_TIMEOUT',
                values: { error: notification.error },
            });

        case 'connect-popup-success':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_CONNECT_POPUP_SUCCESS',
                icon: CheckIcon,
                values: { appName: notification.appName },
            });

        case 'bip-329-labels-imported':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_BIP_329_LABELS_IMPORTED',
            });

        case 'legacy-labeling-migration-success':
            return renderNotificationView(render, notification, {
                variant: 'success',
                message: 'TR_LABELING_MIGRATION_SUCCESS',
                values: {
                    added: notification.added,
                    skipped: notification.skipped,
                },
            });

        default:
            return exhaustive(type);
    }
};
