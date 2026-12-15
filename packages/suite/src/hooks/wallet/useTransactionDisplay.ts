import {
    getTransactionDisplay,
    selectAccountByKey,
    selectIsPhishingTransaction,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { useSelector } from '#src/hooks/suite/useSelector';

type UseTransactionDisplayParams = {
    transaction: WalletAccountTransaction;
    accountKey: AccountKey;
};

/**
 * How a transaction is shown, from the one classifier every surface shares. The phishing verdict
 * and the account's tokens are read here so that each surface classifies with the same inputs.
 */
export const useTransactionDisplay = ({ transaction, accountKey }: UseTransactionDisplayParams) => {
    const accountTokens = useSelector(state => selectAccountByKey(state, accountKey)?.tokens);
    const { isPhishing } = useSelector(state =>
        selectIsPhishingTransaction(state, transaction.txid, accountKey),
    );

    return getTransactionDisplay({ transaction, isSuspicious: isPhishing, accountTokens });
};
