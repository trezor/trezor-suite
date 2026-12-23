import { useState } from 'react';
import { useSelector } from 'react-redux';

import { getNetwork } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    type TransactionsRootState,
    selectAccountByKey,
    selectTransactionByAccountKeyAndTxid,
    useEvmNonceInfo,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import {
    getPendingEvmNonceStatus,
    isPending,
    isSignedByAccount,
    isTransactionBumpable,
    isTransactionCancellable,
} from '@suite-common/wallet-utils';

type TransactionPanelState = AccountsRootState & TransactionsRootState;

type UseTransactionPanelDataParams = {
    accountKey: AccountKey;
    txid: string;
};

/**
 * The transaction with everything the panel decides from. Speed up and Cancel follow the very
 * conditions of the transaction detail modal, so both offer them for the same transactions.
 */
export const useTransactionPanelData = ({ accountKey, txid }: UseTransactionPanelDataParams) => {
    const storedTransaction = useSelector((state: TransactionPanelState) =>
        selectTransactionByAccountKeyAndTxid(state, accountKey, txid),
    );
    const account = useSelector((state: TransactionPanelState) =>
        selectAccountByKey(state, accountKey),
    );
    // A transaction that is just confirming leaves the store for a render or two. Keeping the
    // last copy stops the panel from flashing "not found" at that moment, as the modal does.
    const [lastKnownTransaction, setLastKnownTransaction] = useState(storedTransaction);

    if (storedTransaction !== null && storedTransaction !== lastKnownTransaction) {
        setLastKnownTransaction(storedTransaction);
    }

    const transaction = storedTransaction ?? lastKnownTransaction;
    const { nonceInfo } = useEvmNonceInfo(
        account?.networkType === 'ethereum' ? account : undefined,
    );

    if (transaction === null || account === null || account === undefined) {
        return null;
    }

    const network = getNetwork(account.symbol);
    const networkFeatures = network.accountTypes[account.accountType]?.features ?? network.features;
    const isTransactionPending = isPending(transaction);
    const evmNonce =
        network.networkType === 'ethereum' ? transaction.ethereumSpecific?.nonce : undefined;
    const pendingEvmNonce =
        isTransactionPending && isSignedByAccount(transaction) ? evmNonce : undefined;
    const nonceStatus =
        pendingEvmNonce !== undefined && nonceInfo
            ? getPendingEvmNonceStatus(pendingEvmNonce, nonceInfo)
            : 'ok';
    const isNonceStuck = nonceStatus !== 'ok';

    return {
        transaction,
        account,
        network,
        canSpeedUp:
            transaction.rbfParams !== undefined &&
            isTransactionBumpable(transaction, networkFeatures) &&
            !isNonceStuck,
        canCancel:
            isTransactionCancellable(transaction, isTransactionPending, networkFeatures) &&
            !isNonceStuck,
    };
};
