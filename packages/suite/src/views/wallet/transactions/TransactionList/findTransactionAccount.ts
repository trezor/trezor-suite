import { type Account } from '@suite-common/wallet-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

export const findTransactionAccount = (
    accounts: readonly Account[],
    transaction: WalletAccountTransaction,
) =>
    accounts.find(
        account =>
            account.descriptor === transaction.descriptor &&
            account.symbol === transaction.symbol &&
            account.deviceState === transaction.deviceState,
    );
