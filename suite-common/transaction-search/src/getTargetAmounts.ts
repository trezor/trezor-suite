import { formatNetworkAmount, getTargetAmount } from '@suite-common/wallet-utils';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

export const getTargetAmounts = (transaction: WalletAccountTransaction) => {
    const targets = transaction.targets ?? [];

    return targets.length === 0
        ? [formatNetworkAmount(transaction.amount, transaction.symbol)]
        : targets.flatMap(target => getTargetAmount(target, transaction) || []);
};
