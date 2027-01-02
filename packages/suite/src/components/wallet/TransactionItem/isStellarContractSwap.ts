import { isSwapTransaction } from '@suite-common/wallet-utils';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

// Classic path payments carry an operation type. Contract calls can lack decoded call data.
export const isStellarContractSwap = (transaction: WalletAccountTransaction) =>
    !!transaction.stellarSpecific &&
    !transaction.stellarSpecific.operationType &&
    transaction.type === 'self' &&
    transaction.tokens.length === 1 &&
    isSwapTransaction(transaction);
