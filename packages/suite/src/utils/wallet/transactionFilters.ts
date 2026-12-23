import { endOfDay, startOfDay, startOfYear, subDays } from 'date-fns';

import {
    type SearchAccountLabels,
    advancedSearchTransactions,
} from '@suite-common/transaction-search';
import { getNetworkType } from '@suite-common/wallet-config';
import {
    type TransactionDisplayAsset,
    type TransactionDisplayKind,
    getTransactionDisplay,
    getTransactionDisplayKind,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { isPending } from '@suite-common/wallet-utils';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';

export const TRANSACTION_FILTER_KINDS = [
    'account',
    'network',
    'asset',
    'type',
    'status',
    'date',
    'labelled',
] as const;

export type TransactionFilterKind = (typeof TRANSACTION_FILTER_KINDS)[number];

export const TRANSACTION_FILTER_STATUSES = ['pending', 'confirmed', 'failed'] as const;

export type TransactionFilterStatus = (typeof TRANSACTION_FILTER_STATUSES)[number];

export const TRANSACTION_FILTER_DATE_PRESETS = [
    'today',
    'last7Days',
    'last30Days',
    'last3Months',
    'thisYear',
] as const;

export type TransactionFilterDatePreset = (typeof TRANSACTION_FILTER_DATE_PRESETS)[number];

/** A custom range of whole days, each given by a timestamp within the day, in milliseconds. */
export type TransactionFilterDateRange = {
    from: number;
    to: number;
};

export type TransactionFilter =
    | {
          kind: 'account';
          accountKey: AccountKey;
          /** Every network account of a multi-chain account, which the filter then stands for. */
          groupAccountKeys?: readonly AccountKey[];
      }
    | { kind: 'network'; networkSymbol: NetworkSymbol }
    | { kind: 'asset'; networkSymbol: NetworkSymbol; contractAddress?: string }
    | { kind: 'type'; displayKind: TransactionDisplayKind }
    | { kind: 'status'; status: TransactionFilterStatus }
    | { kind: 'date'; preset: TransactionFilterDatePreset }
    | { kind: 'date'; range: TransactionFilterDateRange }
    | { kind: 'labelled'; isLabelled: boolean };

export type TransactionDateFilter = Extract<TransactionFilter, { kind: 'date' }>;

/** What a menu offers for a filter: the filter and the words that name it. */
export type TransactionFilterOption = {
    filter: TransactionFilter;
    label: string;
    /** A second, quieter name, such as the name of an asset next to its symbol. */
    description?: string;
    /** The network whose icon stands for an account. */
    networkSymbol?: NetworkSymbol;
};

// Only one value of these kinds can hold at a time, so a new one takes the place of the old.
const SINGLE_VALUE_KINDS: readonly TransactionFilterKind[] = ['status', 'date', 'labelled'];

const DAYS_BACK: Record<Exclude<TransactionFilterDatePreset, 'thisYear'>, number> = {
    today: 0,
    last7Days: 6,
    last30Days: 29,
    last3Months: 89,
};

export const isSingleValueTransactionFilterKind = (kind: TransactionFilterKind) =>
    SINGLE_VALUE_KINDS.includes(kind);

// EVM addresses reach the app in mixed EIP-55 casing; elsewhere the case is part of the address.
const normalizeContractAddress = (networkSymbol: NetworkSymbol, contractAddress?: string) => {
    if (contractAddress === undefined) return '';

    return getNetworkType(networkSymbol) === 'ethereum'
        ? contractAddress.toLowerCase()
        : contractAddress;
};

const getDateFilterId = (filter: TransactionDateFilter) =>
    'preset' in filter ? filter.preset : `${filter.range.from}-${filter.range.to}`;

/** Two filters with the same id are the same filter. */
export const getTransactionFilterId = (filter: TransactionFilter): string => {
    switch (filter.kind) {
        case 'account':
            return `account:${filter.accountKey}`;
        case 'network':
            return `network:${filter.networkSymbol}`;
        case 'asset':
            return `asset:${filter.networkSymbol}/${normalizeContractAddress(filter.networkSymbol, filter.contractAddress)}`;
        case 'type':
            return `type:${filter.displayKind}`;
        case 'status':
            return `status:${filter.status}`;
        case 'date':
            return `date:${getDateFilterId(filter)}`;
        case 'labelled':
            return `labelled:${filter.isLabelled}`;
        default:
            return exhaustive(filter);
    }
};

export const hasTransactionFilter = (
    filters: readonly TransactionFilter[],
    filter: TransactionFilter,
) => {
    const filterId = getTransactionFilterId(filter);

    return filters.some(current => getTransactionFilterId(current) === filterId);
};

export const addTransactionFilter = (
    filters: readonly TransactionFilter[],
    filter: TransactionFilter,
): TransactionFilter[] => {
    if (isSingleValueTransactionFilterKind(filter.kind)) {
        return [...filters.filter(current => current.kind !== filter.kind), filter];
    }

    return hasTransactionFilter(filters, filter) ? [...filters] : [...filters, filter];
};

export const removeTransactionFilter = (
    filters: readonly TransactionFilter[],
    filter: TransactionFilter,
): TransactionFilter[] => {
    const filterId = getTransactionFilterId(filter);

    return filters.filter(current => getTransactionFilterId(current) !== filterId);
};

export const toggleTransactionFilter = (
    filters: readonly TransactionFilter[],
    filter: TransactionFilter,
): TransactionFilter[] =>
    hasTransactionFilter(filters, filter)
        ? removeTransactionFilter(filters, filter)
        : addTransactionFilter(filters, filter);

/** The custom range of days among the filters, which the calendar opens with. */
export const findTransactionFilterDateRange = (filters: readonly TransactionFilter[]) =>
    filters.flatMap(filter =>
        filter.kind === 'date' && 'range' in filter ? [filter.range] : [],
    )[0];

export const isTransactionSearchActive = (
    filters: readonly TransactionFilter[],
    searchQuery: string,
) => filters.length > 0 || searchQuery.trim() !== '';

type GetDateFilterBoundsParams = {
    filter: TransactionDateFilter;
    /** The current time in milliseconds. */
    now: number;
};

/** The first and the last second a date filter lets through, in the time zone of the user. */
export const getDateFilterBounds = ({ filter, now }: GetDateFilterBoundsParams) => {
    const toSeconds = (date: Date) => Math.floor(date.getTime() / 1000);

    if ('range' in filter) {
        return {
            from: toSeconds(startOfDay(filter.range.from)),
            to: toSeconds(endOfDay(filter.range.to)),
        };
    }

    const from =
        filter.preset === 'thisYear'
            ? startOfYear(now)
            : subDays(startOfDay(now), DAYS_BACK[filter.preset]);

    return { from: toSeconds(from), to: Infinity };
};

const isSameAsset = (
    asset: TransactionDisplayAsset,
    filter: Extract<TransactionFilter, { kind: 'asset' }>,
) =>
    asset.networkSymbol === filter.networkSymbol &&
    normalizeContractAddress(asset.networkSymbol, asset.contractAddress) ===
        normalizeContractAddress(filter.networkSymbol, filter.contractAddress);

type GetTransactionAssetsParams = {
    transaction: WalletAccountTransaction;
    account: Pick<Account, 'tokens'>;
};

// The assets a row shows amounts of. A row without amounts, such as a contract call, still
// belongs to the coin of its network, which paid its fee.
const getTransactionAssets = ({
    transaction,
    account,
}: GetTransactionAssetsParams): TransactionDisplayAsset[] => {
    const { amountLines } = getTransactionDisplay({
        transaction,
        accountTokens: account.tokens ?? [],
    });

    return amountLines.length > 0
        ? amountLines.map(line => line.asset)
        : [{ networkSymbol: transaction.symbol }];
};

const getTransactionStatus = (transaction: WalletAccountTransaction): TransactionFilterStatus => {
    if (isPending(transaction)) return 'pending';

    return transaction.type === 'failed' ? 'failed' : 'confirmed';
};

type IsTransactionLabelledParams = {
    transaction: WalletAccountTransaction;
    labels: SearchAccountLabels;
};

// A row shows the label of an output, or the label of the address a target pays.
const isTransactionLabelled = ({ transaction, labels }: IsTransactionLabelledParams) =>
    (labels.outputLabels.get(transaction.txid)?.size ?? 0) > 0 ||
    transaction.targets.some(target =>
        target.addresses?.some(address => labels.addressLabels.has(address)),
    );

type MatchesTransactionFilterParams = {
    transaction: WalletAccountTransaction;
    filter: TransactionFilter;
    account: Pick<Account, 'key' | 'symbol' | 'tokens'>;
    labels: SearchAccountLabels;
    now: number;
};

const matchesTransactionFilter = ({
    transaction,
    filter,
    account,
    labels,
    now,
}: MatchesTransactionFilterParams): boolean => {
    switch (filter.kind) {
        case 'account':
            return filter.groupAccountKeys === undefined
                ? account.key === filter.accountKey
                : filter.groupAccountKeys.includes(account.key);
        case 'network':
            return transaction.symbol === filter.networkSymbol;
        case 'asset':
            return getTransactionAssets({ transaction, account }).some(asset =>
                isSameAsset(asset, filter),
            );
        case 'type':
            return getTransactionDisplayKind(transaction) === filter.displayKind;
        case 'status':
            return getTransactionStatus(transaction) === filter.status;
        case 'date': {
            const { from, to } = getDateFilterBounds({ filter, now });
            // A pending transaction the backend gave no time yet is happening now.
            const time = transaction.blockTime || Math.floor(now / 1000);

            return time >= from && time <= to;
        }
        case 'labelled':
            return isTransactionLabelled({ transaction, labels }) === filter.isLabelled;
        default:
            return exhaustive(filter);
    }
};

const groupFiltersByKind = (filters: readonly TransactionFilter[]) =>
    filters.reduce((groups, filter) => {
        const group = groups.get(filter.kind);

        if (group) {
            group.push(filter);
        } else {
            groups.set(filter.kind, [filter]);
        }

        return groups;
    }, new Map<TransactionFilterKind, TransactionFilter[]>());

export type SearchAccountTransactionsParams = {
    account: Pick<Account, 'key' | 'symbol' | 'tokens'>;
    /** Transactions of `account` only. */
    transactions: WalletAccountTransaction[];
    labels: SearchAccountLabels;
    filters: readonly TransactionFilter[];
    searchQuery: string;
    /** The current time in milliseconds, which the date presets count from. */
    now: number;
};

/**
 * What of an account's transactions the filters and the search text leave. Values of one filter
 * kind are alternatives, the kinds all have to hold, and the text is searched in what is left.
 */
export const searchAccountTransactions = ({
    account,
    transactions,
    labels,
    filters,
    searchQuery,
    now,
}: SearchAccountTransactionsParams) => {
    const filterGroups = [...groupFiltersByKind(filters).values()];
    const filteredTransactions =
        filterGroups.length === 0
            ? transactions
            : transactions.filter(transaction =>
                  filterGroups.every(group =>
                      group.some(filter =>
                          matchesTransactionFilter({ transaction, filter, account, labels, now }),
                      ),
                  ),
              );

    return searchQuery.trim() === ''
        ? filteredTransactions
        : advancedSearchTransactions(filteredTransactions, labels, searchQuery);
};

const MIN_SUGGESTION_QUERY_LENGTH = 2;
const MAX_SUGGESTIONS = 6;

/** The filters a typed word names, such as "bitcoin", "sent" or "pending". */
export const suggestTransactionFilters = (
    options: readonly TransactionFilterOption[],
    searchQuery: string,
) => {
    const query = searchQuery.trim().toLowerCase();

    if (query.length < MIN_SUGGESTION_QUERY_LENGTH) return [];

    return options
        .filter(
            ({ label, description }) =>
                label.toLowerCase().includes(query) ||
                description?.toLowerCase().includes(query) === true,
        )
        .slice(0, MAX_SUGGESTIONS);
};
