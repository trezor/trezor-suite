import { useEffect } from 'react';

import { type Account } from '@suite-common/wallet-types';
import { type EvmPendingTxStatus, getReceivedTokenAmount } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { getWrappedNativeOperation } from '@trezor/network-ethereum-suite-common';
import { injectDispatch } from '@trezor/redux-utils';

import { useEvmPendingTxStatus } from '../../transactions/hooks/useEvmPendingTxStatus';
import { yieldActions } from '../yieldReducer';
import { type YieldFlowType, type YieldPendingTransactionState } from '../yieldTypes';

type YieldReceiptToken = {
    address?: string | null;
    decimals: number;
};

type UseYieldPendingTxStatusParams = {
    account: Account | null;
    flowType: YieldFlowType;
    flowKey: string | null;
    pendingTransaction: YieldPendingTransactionState | null | undefined;
    receiptToken?: YieldReceiptToken | null;
};

export type YieldPendingTxTracking = {
    status: EvmPendingTxStatus | null;
    confirmedReceiptAmount: string | null;
};

export const useYieldPendingTxStatus = ({
    account,
    flowType,
    flowKey,
    pendingTransaction,
    receiptToken,
}: UseYieldPendingTxStatusParams): YieldPendingTxTracking => {
    const { dispatch } = useServices(injectDispatch);

    const { status, nonce, speedUpTx, transaction } = useEvmPendingTxStatus(
        account,
        pendingTransaction?.txid ?? null,
        pendingTransaction?.type ?? '',
        pendingTransaction?.nonce,
        pendingTransaction &&
            account &&
            (pendingTransaction.type === 'wrap' || pendingTransaction.type === 'unwrap')
            ? getWrappedNativeOperation({
                  networkSymbol: account.symbol,
                  kind: pendingTransaction.type,
                  amount: pendingTransaction.amount,
              })
            : undefined,
    );

    const txid = pendingTransaction?.txid;
    const storedNonce = pendingTransaction?.nonce;

    useEffect(() => {
        if (status !== 'pending' || !flowKey || !txid || nonce === undefined) return;
        if (nonce === storedNonce && !speedUpTx) return;

        dispatch(
            yieldActions.updatePendingTx({
                flowType,
                flowKey,
                txid,
                nonce,
                speedUpTx: speedUpTx && { txid: speedUpTx.txid, fee: speedUpTx.fee },
            }),
        );
    }, [dispatch, flowKey, flowType, nonce, speedUpTx, status, storedNonce, txid]);

    const confirmedReceiptAmount =
        status === 'confirmed' &&
        pendingTransaction?.type === 'deposit' &&
        transaction &&
        account &&
        receiptToken?.address
            ? getReceivedTokenAmount({
                  networkSymbol: account.symbol,
                  transaction,
                  token: { contract: receiptToken.address, decimals: receiptToken.decimals },
              })
            : null;

    return { status, confirmedReceiptAmount };
};
