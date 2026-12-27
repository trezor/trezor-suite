import { type TransactionDisplayKind, getTransactionDisplay } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { formatNetworkAmount, isTxFeePaid } from '@suite-common/wallet-utils';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { findTransactionCounterpartyAccount } from '#src/components/wallet/TransactionItem/TransactionSubtitle/findTransactionCounterpartyAccount';

const MS_PER_SECOND = 1000;

// These move value around inside the account: nothing came in and nothing went out, so only
// their fee counts.
const INTERNAL_KINDS: readonly TransactionDisplayKind[] = [
    'sentToSelf',
    'swap',
    'wrap',
    'unwrap',
    'stake',
    'unstake',
    'coinjoin',
];

// Nothing these were meant to move has moved.
const VOID_KINDS: readonly TransactionDisplayKind[] = ['failed', 'cancelled'];

export type MonthlyFlowAmount = {
    networkSymbol: NetworkSymbol;
    contractAddress?: string;
    /** In the asset's main units. */
    amount: string;
};

export type MonthlyFlowEntry = {
    kind: TransactionDisplayKind;
    /** In seconds. A pending transaction has none yet. */
    blockTime: number | undefined;
    /** The other side is one of the user's own accounts, so the money never left the wallet. */
    isOwnAccountMove: boolean;
    received: MonthlyFlowAmount[];
    sent: MonthlyFlowAmount[];
    /** Set when this account paid it. */
    fee: MonthlyFlowAmount | undefined;
};

export type MonthlyFlow = {
    fiatIn: BigNumber;
    fiatOut: BigNumber;
    /** Transactions of the month that count, whether or not they could be priced. */
    transactionCount: number;
    /** Some amount had no rate and is missing from the figures. */
    hasUnpricedAmounts: boolean;
};

/** The first moment of the calendar month `now` is in, in the user's time zone. */
export const getMonthStart = (now: Date) =>
    new Date(now.getFullYear(), now.getMonth(), 1).getTime();

type ToMonthlyFlowEntryParams = {
    transaction: WalletAccountTransaction;
    account: Account;
    /** Every account of the wallet, to recognise a move between two of them. */
    accounts: Account[];
};

export const toMonthlyFlowEntry = ({
    transaction,
    account,
    accounts,
}: ToMonthlyFlowEntryParams): MonthlyFlowEntry => {
    const { kind, amountLines } = getTransactionDisplay({
        transaction,
        accountTokens: account.tokens,
    });
    const counted = amountLines.filter(
        line => line.amount !== undefined && line.isStruckThrough !== true,
    );
    const toAmounts = (sign: 'positive' | 'negative') =>
        counted.flatMap(line =>
            line.sign === sign && line.amount !== undefined
                ? [{ ...line.asset, amount: line.amount }]
                : [],
        );
    // Suite decides who paid from the inputs; a sent transaction always cost its sender a fee.
    const isFeePaid =
        isTxFeePaid(transaction) ||
        ((transaction.type === 'sent' || transaction.type === 'self') && transaction.fee !== '0');

    return {
        kind,
        blockTime: transaction.blockTime,
        isOwnAccountMove:
            findTransactionCounterpartyAccount({
                transaction,
                kind,
                accountKey: account.key,
                accounts,
            }) !== undefined,
        received: toAmounts('positive'),
        sent: toAmounts('negative'),
        fee: isFeePaid
            ? {
                  networkSymbol: transaction.symbol,
                  amount: formatNetworkAmount(transaction.fee, transaction.symbol),
              }
            : undefined,
    };
};

/** The value of an amount in the user's currency at that time, or undefined without a rate. */
export type FlowFiatLookup = (
    amount: MonthlyFlowAmount,
    blockTime: number | undefined,
) => BigNumber | undefined;

type CalculateMonthlyFlowParams = {
    entries: readonly MonthlyFlowEntry[];
    /** In milliseconds. */
    monthStart: number;
    getFiatValue: FlowFiatLookup;
};

/**
 * What came into the account and what left it since the month began. Moves between the user's own
 * accounts and failed transactions are left out whole; fees count as money that left.
 */
export const calculateMonthlyFlow = ({
    entries,
    monthStart,
    getFiatValue,
}: CalculateMonthlyFlowParams): MonthlyFlow => {
    let fiatIn = new BigNumber(0);
    let fiatOut = new BigNumber(0);
    let transactionCount = 0;
    let hasUnpricedAmounts = false;

    entries.forEach(entry => {
        const isOfThisMonth =
            entry.blockTime === undefined || entry.blockTime * MS_PER_SECOND >= monthStart;

        if (!isOfThisMonth || entry.isOwnAccountMove || VOID_KINDS.includes(entry.kind)) {
            return;
        }

        const isInternal = INTERNAL_KINDS.includes(entry.kind);
        const valueOf = (amounts: readonly MonthlyFlowAmount[]) =>
            amounts.reduce((total, amount) => {
                const fiatValue = getFiatValue(amount, entry.blockTime);

                if (fiatValue === undefined) {
                    hasUnpricedAmounts = true;

                    return total;
                }

                return total.plus(fiatValue);
            }, new BigNumber(0));

        transactionCount += 1;
        fiatIn = fiatIn.plus(valueOf(isInternal ? [] : entry.received));
        fiatOut = fiatOut
            .plus(valueOf(isInternal ? [] : entry.sent))
            .plus(valueOf(entry.fee === undefined ? [] : [entry.fee]));
    });

    return { fiatIn, fiatOut, transactionCount, hasUnpricedAmounts };
};

type IsMonthLoadedParams = {
    /** Every transaction Suite has loaded for the accounts, pending ones included. */
    blockTimes: readonly (number | undefined)[];
    /** The accounts have no older transaction left to load. */
    isComplete: boolean;
    monthStart: number;
};

/** Whether the loaded transactions reach back past the start of the month. */
export const isMonthLoaded = ({ blockTimes, isComplete, monthStart }: IsMonthLoadedParams) =>
    isComplete ||
    blockTimes.some(blockTime => blockTime !== undefined && blockTime * MS_PER_SECOND < monthStart);
