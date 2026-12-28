import { type TransactionDisplayKind } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { findIndexedAccountsByAddress } from './accountAddressIndex';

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

type Transaction = FindTransactionCounterpartyAccountParams['transaction'];

// The one account every input of the transaction belongs to, as `findTransactionSenderAccount`
// of wallet-utils finds it. An input of someone else's, or of a second account, means no sender.
const findSenderAccount = (transaction: Transaction, accounts: Account[]): Account | undefined => {
    const inputs = transaction.details?.vin ?? [];
    let sender: Account | undefined;

    for (const input of inputs) {
        if (!input.addresses?.length) {
            return undefined;
        }

        for (const address of input.addresses) {
            const [account] = findIndexedAccountsByAddress(accounts, transaction.symbol, address);

            if (account === undefined || (sender !== undefined && account.key !== sender.key)) {
                return undefined;
            }

            sender = account;
        }
    }

    return sender;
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
            const account = findIndexedAccountsByAddress(
                accounts,
                transaction.symbol,
                address,
            ).find(({ key }) => key !== accountKey);

            if (account) {
                return { direction: 'to', account };
            }
        }

        return undefined;
    }

    if (kind === 'received') {
        const account = findSenderAccount(transaction, accounts);

        return account && account.key !== accountKey ? { direction: 'from', account } : undefined;
    }

    return undefined;
};
