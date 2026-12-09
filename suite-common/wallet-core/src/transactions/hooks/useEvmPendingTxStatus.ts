import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import {
    type Account,
    type EvmTransactionPurpose,
    type WalletAccountTransaction,
} from '@suite-common/wallet-types';
import {
    type EvmOperation,
    type EvmPendingTxStatus,
    findTrackedEvmTransaction,
    getEvmPendingTxStatus,
    getEvmReplacementTxid,
    getPollIntervalMs,
    getWalletEvmTransactionPurpose,
} from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { fetchAndUpdateAccountThunk } from '../../accounts/accountsThunks';
import { type FeesRootState, selectConvertedNetworkFeeInfo } from '../../fees/feesReducer';
import { type TransactionsRootState } from '../transactionsReducerTypes';
import { selectAccountTransactions } from '../transactionsSelectors';

export type { EvmPendingTxStatus };

interface TrackedNonce {
    txid: string;
    nonce: number;
}

export interface EvmPendingTxTracking {
    transaction?: WalletAccountTransaction;
    speedUpTx?: WalletAccountTransaction;
    status: EvmPendingTxStatus | null;
    nonce: number | undefined;
    // The hash that replaced the tracked one while making the expected call; the caller follows it.
    replacementTxid: string | undefined;
}

export const useEvmPendingTxStatus = (
    account: Account | null,
    txid: string | null,
    expectedPurpose: EvmTransactionPurpose,
    persistedNonce?: number,
    // When given, a same-nonce replacement has to make exactly this call to complete the flow.
    expectedOperation?: EvmOperation,
): EvmPendingTxTracking => {
    const { dispatch } = useServices(injectDispatch);

    const transactions = useSelector((state: TransactionsRootState) =>
        selectAccountTransactions(state, account?.key ?? null),
    );
    const feeInfo = useSelector((state: FeesRootState) =>
        selectConvertedNetworkFeeInfo(state, account?.symbol),
    );

    const [trackedNonce, setTrackedNonce] = useState<TrackedNonce | null>(null);

    const knownNonce =
        persistedNonce ?? (trackedNonce?.txid === txid ? trackedNonce.nonce : undefined);

    const trackedTransaction = txid
        ? findTrackedEvmTransaction({ transactions, txid, nonce: knownNonce })
        : undefined;

    const nonce = trackedTransaction?.transaction.ethereumSpecific?.nonce ?? knownNonce;

    useEffect(() => {
        if (!txid || nonce === undefined || persistedNonce !== undefined) return;

        setTrackedNonce(current =>
            current?.txid === txid && current.nonce === nonce ? current : { txid, nonce },
        );
    }, [nonce, persistedNonce, txid]);

    const pollIntervalMs = getPollIntervalMs(feeInfo?.blockTime);

    const status = account
        ? getEvmPendingTxStatus({ txid, trackedTransaction, expectedPurpose, expectedOperation })
        : null;
    const replacementTxid =
        expectedOperation === undefined
            ? undefined
            : getEvmReplacementTxid({ trackedTransaction, expectedOperation });

    useEffect(() => {
        if (status !== 'pending' || !account?.key) {
            return undefined;
        }

        const interval = setInterval(() => {
            dispatch(fetchAndUpdateAccountThunk({ accountKey: account?.key }));
        }, pollIntervalMs);

        return () => clearInterval(interval);
    }, [status, account?.key, dispatch, pollIntervalMs]);

    const speedUpTx =
        trackedTransaction?.isReplacement &&
        (expectedOperation
            ? replacementTxid !== undefined
            : getWalletEvmTransactionPurpose(trackedTransaction.transaction) === expectedPurpose)
            ? trackedTransaction.transaction
            : undefined;

    return {
        status,
        nonce,
        speedUpTx,
        transaction: trackedTransaction?.transaction,
        replacementTxid,
    };
};
