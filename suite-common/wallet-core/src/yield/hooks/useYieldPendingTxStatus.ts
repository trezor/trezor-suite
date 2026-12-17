import { useEffect } from 'react';

import { type Account } from '@suite-common/wallet-types';
import { type EvmPendingTxStatus, getReceivedTokenAmount } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { useEvmPendingTxStatus } from '../../transactions/hooks/useEvmPendingTxStatus';
import { yieldActions } from '../yieldReducer';
import { type YieldFlowType, type YieldPendingTransactionState } from '../yieldTypes';

type YieldTransferToken = {
    address?: string | null;
    decimals: number;
};

type UseYieldPendingTxStatusParams = {
    account: Account | null;
    flowType: YieldFlowType;
    flowKey: string | null;
    pendingTransaction: YieldPendingTransactionState | null | undefined;
    assetToken?: YieldTransferToken | null;
    receiptToken?: YieldTransferToken | null;
};

export type YieldPendingTxTracking = {
    status: EvmPendingTxStatus | null;
    confirmedReceivedAmount: string | null;
};

export const useYieldPendingTxStatus = ({
    account,
    flowType,
    flowKey,
    pendingTransaction,
    assetToken,
    receiptToken,
}: UseYieldPendingTxStatusParams): YieldPendingTxTracking => {
    const { dispatch } = useServices(injectDispatch);

    const { status, nonce, speedUpTx, transaction } = useEvmPendingTxStatus(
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

    const getReceivedToken = () => {
        const type = pendingTransaction?.type;

        switch (type) {
            case 'deposit':
                return receiptToken;
            case 'redeem':
                return assetToken;
            case 'approve':
            case 'revoke':
            case 'withdraw':
            case 'claim':
            case 'wrap':
            case 'unwrap':
            case undefined:
                return null;
            default:
                return exhaustive(type);
        }
    };
    const receivedToken = getReceivedToken();
    const confirmedReceivedAmount =
        status === 'confirmed' && transaction && account && receivedToken?.address
            ? getReceivedTokenAmount({
                  networkSymbol: account.symbol,
                  transaction,
                  token: { contract: receivedToken.address, decimals: receivedToken.decimals },
              })
            : null;

    return { status, confirmedReceivedAmount };
};
