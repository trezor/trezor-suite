import { type Account } from '@suite-common/wallet-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

type TransactionOwner = Pick<WalletAccountTransaction, 'descriptor' | 'symbol' | 'deviceState'>;

const getOwnerId = ({ descriptor, symbol, deviceState }: TransactionOwner) =>
    [deviceState, symbol, descriptor].join('/');

/**
 * Finds the accounts of many transactions without scanning the accounts for each of them, which
 * a list of every account of a wallet would otherwise do thousands of times.
 */
export const createTransactionAccountFinder = (accounts: readonly Account[]) => {
    const accountsByOwnerId = new Map(accounts.map(account => [getOwnerId(account), account]));

    return (transaction: TransactionOwner) => accountsByOwnerId.get(getOwnerId(transaction));
};
