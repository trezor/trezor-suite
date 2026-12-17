import { type TranslationKey } from '@suite/intl';
import { type NetworkType } from '@suite-common/wallet-config';
import { TRANSACTION_DISPLAY_KINDS, type TransactionDisplayKind } from '@suite-common/wallet-core';

import {
    TRANSACTION_FILTER_KINDS,
    TRANSACTION_FILTER_STATUSES,
    type TransactionFilter,
    type TransactionFilterDatePreset,
    type TransactionFilterKind,
    type TransactionFilterOption,
    type TransactionFilterStatus,
    getTransactionFilterId,
} from '#src/utils/wallet/transactionFilters';

export type TransactionFilterOptions = Record<TransactionFilterKind, TransactionFilterOption[]>;

export const TRANSACTION_FILTER_KIND_LABELS: Record<TransactionFilterKind, TranslationKey> = {
    account: 'TR_TX_FILTER_ACCOUNT',
    network: 'TR_TX_FILTER_NETWORK',
    asset: 'TR_TX_FILTER_ASSET',
    type: 'TR_TX_FILTER_TYPE',
    status: 'TR_TX_FILTER_STATUS',
    date: 'TR_TX_FILTER_DATE',
    labelled: 'TR_TX_FILTER_LABEL',
};

// A type is named as its rows are, so the filter and the list cannot drift apart. A Stellar ledger
// operation is the exception: each row has its own name, so the filter names the group.
export const TRANSACTION_FILTER_TYPE_LABELS: Record<TransactionDisplayKind, TranslationKey> = {
    received: 'TR_TX_LABEL_RECEIVED',
    sent: 'TR_TX_LABEL_SENT',
    sentToSelf: 'TR_TX_LABEL_SENT_TO_SELF',
    cancelled: 'TR_TX_LABEL_CANCELLED',
    swap: 'TR_TX_LABEL_SWAPPED',
    wrap: 'TR_TX_LABEL_WRAPPED',
    unwrap: 'TR_TX_LABEL_UNWRAPPED',
    stake: 'TR_TX_LABEL_STAKED',
    unstake: 'TR_TX_LABEL_UNSTAKED',
    claim: 'TR_TX_LABEL_CLAIMED',
    vote: 'TR_TX_LABEL_DELEGATED_VOTE',
    approve: 'TR_TX_LABEL_APPROVED',
    revoke: 'TR_TX_LABEL_REVOKED',
    contractCall: 'TR_TX_LABEL_CONTRACT_CALL',
    contractDeployment: 'TR_TX_LABEL_DEPLOYED_CONTRACT',
    coinjoin: 'TR_TX_LABEL_COINJOIN',
    stellarOperation: 'TR_TX_FILTER_TYPE_STELLAR_OPERATION',
    unknown: 'TR_TX_LABEL_UNKNOWN',
    failed: 'TR_TX_LABEL_FAILED',
};

export const TRANSACTION_FILTER_STATUS_LABELS: Record<TransactionFilterStatus, TranslationKey> = {
    pending: 'TR_TX_FILTER_STATUS_PENDING',
    confirmed: 'TR_TX_FILTER_STATUS_CONFIRMED',
    failed: 'TR_TX_FILTER_STATUS_FAILED',
};

export const TRANSACTION_FILTER_DATE_LABELS: Record<TransactionFilterDatePreset, TranslationKey> = {
    today: 'TR_TX_FILTER_DATE_TODAY',
    last7Days: 'TR_TX_FILTER_DATE_LAST_7_DAYS',
    last30Days: 'TR_TX_FILTER_DATE_LAST_30_DAYS',
    last3Months: 'TR_TX_FILTER_DATE_LAST_3_MONTHS',
    thisYear: 'TR_TX_FILTER_DATE_THIS_YEAR',
};

const BITCOIN_LIKE_KINDS: readonly TransactionDisplayKind[] = [
    'received',
    'sent',
    'sentToSelf',
    'coinjoin',
    'unknown',
];

// The classifier names these kinds only from data of the listed network types, so a list
// without those networks can never hold one. Kinds not listed here can occur anywhere else.
const KIND_NETWORK_TYPES: Partial<Record<TransactionDisplayKind, readonly NetworkType[]>> = {
    cancelled: ['ethereum'],
    wrap: ['ethereum'],
    unwrap: ['ethereum'],
    approve: ['ethereum'],
    revoke: ['ethereum'],
    stake: ['ethereum', 'solana', 'cardano', 'tron'],
    unstake: ['ethereum', 'solana', 'cardano', 'tron'],
    claim: ['ethereum', 'solana', 'cardano', 'tron'],
    vote: ['cardano', 'tron'],
    contractDeployment: ['ethereum', 'tron'],
    stellarOperation: ['stellar'],
    coinjoin: ['bitcoin'],
};

/** The transaction types that can occur on the given network types, in the classifier's order. */
export const getOfferedTransactionDisplayKinds = (networkTypes: readonly NetworkType[]) => {
    const hasOtherThanBitcoin = networkTypes.some(networkType => networkType !== 'bitcoin');

    return TRANSACTION_DISPLAY_KINDS.filter(kind => {
        const kindNetworkTypes = KIND_NETWORK_TYPES[kind];

        if (kindNetworkTypes !== undefined) {
            return kindNetworkTypes.some(networkType => networkTypes.includes(networkType));
        }

        return hasOtherThanBitcoin || BITCOIN_LIKE_KINDS.includes(kind);
    });
};

export const getOfferedTransactionFilterStatuses = (
    displayKinds: readonly TransactionDisplayKind[],
) =>
    TRANSACTION_FILTER_STATUSES.filter(
        status => status !== 'failed' || displayKinds.includes('failed'),
    );

// One account, network or asset to choose from is no choice, so those filters are left out.
const MIN_OPTIONS: Partial<Record<TransactionFilterKind, number>> = {
    account: 2,
    network: 2,
    asset: 2,
};

export const getOfferedTransactionFilterKinds = (options: TransactionFilterOptions) =>
    TRANSACTION_FILTER_KINDS.filter(kind => options[kind].length >= (MIN_OPTIONS[kind] ?? 1));

export const findTransactionFilterOption = (
    options: TransactionFilterOptions,
    filter: TransactionFilter,
) => {
    const filterId = getTransactionFilterId(filter);

    return options[filter.kind].find(option => getTransactionFilterId(option.filter) === filterId);
};
