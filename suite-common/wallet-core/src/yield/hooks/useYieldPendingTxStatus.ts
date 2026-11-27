import { useEffect } from 'react';

import { type Account } from '@suite-common/wallet-types';
import { type EvmPendingTxStatus } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useEvmPendingTxStatus } from '../../transactions/hooks/useEvmPendingTxStatus';
import { yieldActions } from '../yieldReducer';
import { type YieldFlowType, type YieldPendingTransactionState } from '../yieldTypes';

interface UseYieldPendingTxStatusParams {
    account: Account | null;
    flowType: YieldFlowType;
    flowKey: string | null;
    pendingTransaction: YieldPendingTransactionState | null | undefined;
}

export const useYieldPendingTxStatus = ({
    account,
    flowType,
    flowKey,
    pendingTransaction,
}: UseYieldPendingTxStatusParams): EvmPendingTxStatus | null => {
    const { dispatch } = useServices(injectDispatch);

    const { status, nonce, speedUpTx } = useEvmPendingTxStatus(
        account,
        pendingTransaction?.txid ?? null,
        pendingTransaction?.type ?? '',
        pendingTransaction?.nonce,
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

    return status;
};
