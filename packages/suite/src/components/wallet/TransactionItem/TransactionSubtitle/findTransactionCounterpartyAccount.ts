import { type TransactionDisplayKind } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { findAccountsByAddress, findTransactionSenderAccount } from '@suite-common/wallet-utils';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

export type TransactionCounterpartyAccount = {
    direction: 'to' | 'from';
    account: Account;
};

export type FindTransactionCounterpartyAccountParams = {
    transaction: Pick<WalletAccountTransaction, 'symbol' | 'targets' | 'tokens' | 'details'>;
    kind: TransactionDisplayKind;
    accountKey: AccountKey;
    accounts: Account[];
};

/**
 * The user's other account a plain transfer went to or came from. A transfer between two of the
 * user's accounts stays two rows, one per account, and each of them names the other account.
 */
export const findTransactionCounterpartyAccount = ({
    transaction,
    kind,
    accountKey,
    accounts,
}: FindTransactionCounterpartyAccountParams): TransactionCounterpartyAccount | undefined => {
    if (kind === 'sent') {
        const recipientAddresses = [
            ...transaction.targets.flatMap(target => target.addresses ?? []),
            ...transaction.tokens.map(transfer => transfer.to),
        ];

        for (const address of recipientAddresses) {
            const account = findAccountsByAddress(transaction.symbol, address, accounts).find(
                ({ key }) => key !== accountKey,
            );

            if (account) {
                return { direction: 'to', account };
            }
        }

        return undefined;
    }

    if (kind === 'received') {
        const account = findTransactionSenderAccount(transaction, accounts);

        return account && account.key !== accountKey ? { direction: 'from', account } : undefined;
    }

    return undefined;
};
