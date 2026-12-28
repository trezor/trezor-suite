import { type CSSProperties } from 'react';

import { type DesktopAppUpdateState } from '@suite-common/suite-constants';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type FormStateTradingExchange } from '@suite-common/wallet-types';
import { type DEVICE, type TokenInfo } from '@trezor/connect';
import type { Protocol } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type UnknownTranslationKey = string;

/**
 * How to take back the change a `plain-message` toast confirms. It sits in the store with the
 * toast, so it is plain data and names an account by its number, never by its device.
 */
export type PlainMessageUndo =
    | { kind: 'unarchive-multichain-account'; accountIndex: number }
    | { kind: 'show-multichain-network'; accountIndex: number; networkSymbol: NetworkSymbol }
    | { kind: 'show-token'; networkSymbol: NetworkSymbol; contractAddress: string };

export type NotificationId = number;

export interface NotificationOptions {
    seen?: boolean;
    autoClose?: number | false;
    style?: CSSProperties;
}

type TransactionNotificationPayload = {
    /** The amount in main units, unformatted: the notification is rendered, not the string. */
    amount: string;
    device?: TrezorDevice;
    descriptor: string;
    symbol: NetworkSymbol;
    txid: string;
};

type BaseTransactionNotificationPayload = Omit<TransactionNotificationPayload, 'amount'>;

type SentTransactionNotification = {
    type: 'tx-sent';
    token?: TokenInfo;
} & TransactionNotificationPayload;

type RawSentTransactionNotification = {
    type: 'raw-tx-sent';
} & BaseTransactionNotificationPayload;

type RevokeTransactionNotification = {
    type: 'tx-revoked';
    token: TokenInfo;
} & TransactionNotificationPayload;

type ApproveTransactionNotification = {
    type: 'tx-approved';
    token: TokenInfo;
    isInfiniteApproval: boolean;
} & TransactionNotificationPayload;

type ExchangeTransactionNotification = {
    type: 'tx-exchange';
    metadata: FormStateTradingExchange;
} & TransactionNotificationPayload;

export type WrapTransactionAsset = {
    symbol: NetworkSymbol;
    displaySymbol: string;
    contractAddress?: string;
    amount: string;
};

type WrapTransactionMetadata = {
    send: WrapTransactionAsset;
    receive: WrapTransactionAsset;
};

// Set when the wrap/unwrap is a step of a yield deposit/withdraw rather than the standalone page,
// which report their analytics on `yield/deposit` / `yield/withdraw` instead.
type YieldFlowStepFlag = {
    isYieldFlowStep?: boolean;
};

type WrapTransactionNotification = {
    type: 'tx-wrap';
    metadata: WrapTransactionMetadata;
} & YieldFlowStepFlag &
    TransactionNotificationPayload;

type UnwrapTransactionNotification = {
    type: 'tx-unwrap';
    metadata: WrapTransactionMetadata;
} & YieldFlowStepFlag &
    TransactionNotificationPayload;

type ReceivedTransactionNotification = {
    type: 'tx-received' | 'tx-confirmed';
    token?: Pick<TokenInfo, 'contract' | 'name' | 'symbol' | 'decimals'>;
} & TransactionNotificationPayload;

export type EarnTransactionStage = 'pending' | 'sped-up' | 'confirmed';

type EarnTransactionNotificationPayload = {
    stage: EarnTransactionStage;
} & BaseTransactionNotificationPayload;

type StakedTransactionNotification = {
    type: 'tx-staked';
} & EarnTransactionNotificationPayload;

type UnstakedTransactionNotification = {
    type: 'tx-unstaked';
} & EarnTransactionNotificationPayload;

type ClaimedTransactionNotification = {
    type: 'tx-claimed';
} & EarnTransactionNotificationPayload;

type WithdrawnTransactionNotification = {
    type: 'tx-withdrawn';
} & EarnTransactionNotificationPayload;

type VotedTransactionNotification = {
    type: 'tx-voted';
} & EarnTransactionNotificationPayload;

type YieldDepositTransactionNotification = {
    type: 'tx-yield-deposit';
} & EarnTransactionNotificationPayload;

type YieldWithdrawTransactionNotification = {
    type: 'tx-yield-withdraw';
} & EarnTransactionNotificationPayload;

type YieldClaimTransactionNotification = {
    type: 'tx-yield-claim';
} & EarnTransactionNotificationPayload;

type AccountAddedNotification = {
    type: 'account-added';
    networkName: string;
};

type AccountsDiscoveredNotification = {
    type: 'accounts-discovered';
    count: number;
    networkName: string;
};

export type ErrorToastPayload = {
    type:
        | 'error'
        | 'discovery-error'
        | 'verify-address-error'
        | 'verify-xpub-error'
        | 'sign-message-error'
        | 'verify-message-error'
        | 'sign-tx-error'
        | 'broadcast-tx-error'
        | 'metadata-auth-error'
        | 'metadata-not-found-error'
        | 'metadata-unexpected-error'
        | 'device-authenticity-error'
        | 'cardano-delegate-error'
        | 'cardano-withdrawal-error';
    error: string;
};

export type ToastPayload<TranslationKey extends UnknownTranslationKey = UnknownTranslationKey> = (
    | {
          type: 'acquire-error';
          error: string;
          device?: TrezorDevice;
      }
    | {
          type:
              | 'settings-applied'
              | 'pin-changed'
              | 'wipe-code-changed'
              | 'wipe-code-removed'
              | 'device-wiped'
              | 'device-forgotten'
              | 'backup-success'
              | 'backup-failed'
              | 'sign-message-success'
              | 'verify-message-success'
              | 'verify-message-cancelled'
              | 'device-authenticity-success'
              | 'clear-storage'
              | 'add-token-success'
              | 'activate-token-success'
              | 'deactivate-token-success'
              | 'auto-updater-no-new'
              | 'auto-eject-settings'
              | 'qr-incorrect-address'
              | 'copy-to-clipboard'
              | 'tor-is-slow'
              | 'coinjoin-interrupted'
              | 'firmware-language-changed'
              | 'firmware-language-fetch-error'
              | 'estimated-fee-error'
              | 'not-enough-funds-error'
              | 'could-not-parse-csv'
              | 'thp-credentials-reset'
              | 'sign-transaction-timeout'
              | 'suite-sync-keys-error'
              | 'suite-sync-enabled'
              | 'bip-329-labels-imported';
      }
    | {
          type: 'legacy-labeling-migration-success';
          added: number;
          skipped: number;
      }
    | SentTransactionNotification
    | ApproveTransactionNotification
    | RevokeTransactionNotification
    | ExchangeTransactionNotification
    | WrapTransactionNotification
    | UnwrapTransactionNotification
    | RawSentTransactionNotification
    | ErrorToastPayload
    | {
          type: 'trading-error';
          errorCode: string;
          values?: Record<string, string | number | boolean | undefined>;
          message?: string;
      }
    | {
          type: 'auto-updater-error';
          state: DesktopAppUpdateState;
      }
    | {
          type: 'auto-updater-new-version-first-run' | 'auto-updater-os-not-supported';
          version: string;
      }
    | {
          type: 'user-feedback-send-success' | 'user-feedback-send-error';
      }
    | {
          type: 'qr-incorrect-coin-scheme-protocol';
          coin: string;
      }
    | {
          type: 'qr-unknown-scheme-protocol';
          scheme: string;
          error: string;
      }
    | {
          type: 'coin-scheme-protocol';
          scheme: Protocol;
          address: string;
          amount?: string;
      }
    | {
          type: 'suite-sync-keys-error';
      }
    | {
          type: 'tor-toggle-error';
          error: TranslationKey;
      }
    | {
          type: 'firmware-authenticity-check-error';
          translationKey: TranslationKey;
      }
    | StakedTransactionNotification
    | UnstakedTransactionNotification
    | ClaimedTransactionNotification
    | WithdrawnTransactionNotification
    | VotedTransactionNotification
    | YieldDepositTransactionNotification
    | YieldWithdrawTransactionNotification
    | YieldClaimTransactionNotification
    | AccountAddedNotification
    | AccountsDiscoveredNotification
    | {
          type: 'cannot-open-bluetooth-settings-error';
      }
    | {
          type: 'connect-popup-success';
          appName: string;
      }
    | {
          type: 'plain-message';
          translationKey: TranslationKey;
          values?: Record<string, string | number>;
          undo?: PlainMessageUndo;
      }
) &
    NotificationOptions;

export const AUTH_DEVICE = 'auth-device';
export type NotificationEventPayload = (
    | {
          type: typeof AUTH_DEVICE;
      }
    | ReceivedTransactionNotification
    | {
          type: typeof DEVICE.CONNECT | typeof DEVICE.CONNECT_UNACQUIRED;
          device: TrezorDevice;
      }
) &
    NotificationOptions;

export interface CommonNotificationPayload {
    id: NotificationId; // programmer provided, might be used to find and close notification programmatically
    device?: TrezorDevice; // used to close notifications for device
    closed?: boolean;
    error?: string;
}

export type ToastNotification<
    TranslationKey extends UnknownTranslationKey = UnknownTranslationKey,
> = {
    context: 'toast';
} & CommonNotificationPayload &
    ToastPayload<TranslationKey>;
type EventNotification = { context: 'event' } & CommonNotificationPayload &
    NotificationEventPayload;

export type NotificationEntry<TranslationKey extends string = UnknownTranslationKey> =
    ToastNotification<TranslationKey> | EventNotification;

export type AddNotificationAction<TranslationKey extends string = UnknownTranslationKey> = {
    payload: NotificationEntry<TranslationKey>;
};

export type NotificationsState<TranslationKey extends string = UnknownTranslationKey> =
    NotificationEntry<TranslationKey>[];

export type NotificationsRootState<TranslationKey extends string = UnknownTranslationKey> = {
    notifications: NotificationsState<TranslationKey>;
};

export type TransactionNotification = Extract<
    NotificationEntry,
    { type: TransactionNotificationType }
>;

// Derived from the payload union so every new `tx-*` notification is forced through
// the `satisfies Record<TransactionNotificationType, ...>` maps in consumers.
// Must stay in sync with the runtime check in `isTransactionNotification`.
export type TransactionNotificationType = Extract<
    NotificationEntry['type'],
    `tx-${string}` | 'raw-tx-sent'
>;
