import { TransactionTokenMetadataProvider } from '@suite-common/token';
import { getNetwork } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import {
    type GroupedTransactionsByDate,
    getTransactionWithLowestNonce,
    groupJointTransactions,
} from '@suite-common/wallet-utils';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { CoinjoinBatchItem } from '#src/components/wallet/TransactionItem/CoinjoinBatchItem';
import { TransactionItem } from '#src/components/wallet/TransactionItem/TransactionItem';

import { TransactionsGroup } from './TransactionsGroup/TransactionsGroup';
import { createTransactionAccountFinder } from './createTransactionAccountFinder';

interface TransactionGroupedListProps {
    transactionGroups: GroupedTransactionsByDate;
    accounts: readonly Account[];
    isPending: boolean;
    /** Rows of several accounts, or of one asset's transfers, each name their account. */
    isAccountShown?: boolean;
    isBumpFeeAllowed?: boolean;
    onTransactionDetailOpen?: (transaction: WalletAccountTransaction) => void;
}

export const TransactionGroupedList = ({
    transactionGroups,
    accounts,
    isPending,
    isAccountShown = false,
    isBumpFeeAllowed = true,
    onTransactionDetailOpen,
}: TransactionGroupedListProps) => {
    const findTransactionAccount = createTransactionAccountFinder(accounts);

    const transactionWithLowestNonce: WalletAccountTransaction | null =
        getTransactionWithLowestNonce(transactionGroups);

    return Object.entries(transactionGroups).map(([dateKey, value], groupIndex) => (
        <TransactionsGroup key={dateKey} dateKey={dateKey} isPending={isPending} index={groupIndex}>
            {groupJointTransactions(value).map((item, index) => {
                if (item.type === 'joint-batch') {
                    return (
                        <CoinjoinBatchItem
                            key={item.rounds[0]?.txid}
                            transactions={item.rounds}
                            isPending={isPending}
                            onTransactionDetailOpen={onTransactionDetailOpen}
                        />
                    );
                }

                const account = findTransactionAccount(item.tx);

                if (account === undefined) return null;

                // The list may span networks, so each row takes the network of its own account.
                const network = getNetwork(account.symbol);

                return (
                    <TransactionTokenMetadataProvider
                        key={`${account.key}/${item.tx.txid}`}
                        transaction={item.tx}
                    >
                        <TransactionItem
                            transaction={item.tx}
                            isPending={isPending}
                            accountKey={account.key}
                            network={network}
                            accountType={account.accountType}
                            index={index}
                            isAccountShown={isAccountShown}
                            onTransactionDetailOpen={onTransactionDetailOpen}
                            disableBumpFee={
                                !isBumpFeeAllowed ||
                                (network.networkType === 'ethereum'
                                    ? item.tx.txid !== transactionWithLowestNonce?.txid
                                    : item.tx.type === 'joint')
                            }
                        />
                    </TransactionTokenMetadataProvider>
                );
            })}
        </TransactionsGroup>
    ));
};
