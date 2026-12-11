import { useEffect, useRef, useState } from 'react';

import { type TranslationKey } from '@suite/intl';
import { openModal } from '@suite/modal';
import { commonQueryKeys, useMutation, useQueryClient } from '@suite-common/react-query';
import {
    type EvmPendingTxStatus,
    type LidoTransactionData,
    type LidoTransactionKind,
    type YieldFlowDisplayToken,
    findPendingLidoTransaction,
    getAccountTransactionLidoKind,
    selectAccountTransactions,
    useEvmPendingTxStatus,
} from '@suite-common/wallet-core';
import { type Account, type EvmTransactionPurpose } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { getLidoDeployment } from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type SubmitLidoTransactionFailureReason,
    submitLidoTransactionThunk,
} from '#src/actions/wallet/lido/submitLidoTransactionThunk';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useDeviceReadyGuardWithToast } from '#src/hooks/wallet/useDeviceReadyGuardWithToast';

// A device failure is reported by a toast, so the flow has nothing to add to it.
const ERROR_ID_BY_FAILURE_REASON: Record<
    SubmitLidoTransactionFailureReason,
    TranslationKey | null
> = {
    'unsupported-network': 'TR_EARN_YIELD_ERROR_GENERIC',
    'missing-chain-id': 'TR_EARN_YIELD_ERROR_GENERIC',
    'missing-fee-level': 'TR_EARN_YIELD_ERROR_GENERIC',
    'fee-estimation-failed': 'TR_EARN_YIELD_ERROR_FEE_ESTIMATION',
    device: null,
    broadcast: 'TR_EARN_YIELD_ERROR_PUSH_FAILED',
    unknown: 'TR_EARN_YIELD_ERROR_GENERIC',
};

// The Lido calls other than the approval have no purpose of their own.
const PURPOSE_BY_KIND: Record<LidoTransactionKind, EvmTransactionPurpose> = {
    stake: 'unknown',
    approve: 'approve',
    'request-withdrawal': 'unknown',
    claim: 'unknown',
};

export type LidoBroadcast = {
    // The hash that was broadcast; a replacement is followed by its nonce.
    txid: string;
    // Empty for a transaction found pending on the account, whose amount was entered elsewhere.
    amount: string;
};

type SubmitLidoTransactionParams = {
    transaction: LidoTransactionData;
    amount: string;
    token: YieldFlowDisplayToken;
};

type UseLidoTransactionParams = {
    account: Account;
    kind: LidoTransactionKind;
};

export type LidoTransaction = {
    submit: (params: SubmitLidoTransactionParams) => Promise<void>;
    isSubmitting: boolean;
    // What the flow follows to its end: what this visit has broadcast, or the transaction of this
    // kind it found pending on the account, broadcast before the flow was left and reopened.
    broadcast: LidoBroadcast | null;
    pendingTxid: string | null;
    status: EvmPendingTxStatus | null;
    isConfirmed: boolean;
    // Why the last submit or the transaction it broadcast failed; null once another is submitted.
    errorId: TranslationKey | null;
    resetBroadcast: () => void;
    // The followed transaction as the account knows it, or the one that replaced it; null until
    // the account has it.
    transaction: WalletAccountTransaction | null;
    openTxDetail: (txid: string) => void;
};

/** One Lido transaction of a flow: its submit, the broadcast it led to and its confirmation. */
export const useLidoTransaction = ({
    account,
    kind,
}: UseLidoTransactionParams): LidoTransaction => {
    const { dispatch } = useServices(injectDispatch);
    const queryClient = useQueryClient();
    const ensureDeviceReady = useDeviceReadyGuardWithToast(account.deviceState);
    const [broadcast, setBroadcast] = useState<LidoBroadcast | null>(null);
    const [errorId, setErrorId] = useState<TranslationKey | null>(null);
    const isSubmittingRef = useRef(false);
    const accountKey = account.key;
    const deployment = getLidoDeployment(account.symbol);
    const transactions = useSelector(state => selectAccountTransactions(state, accountKey));

    const pendingTransaction =
        deployment === null
            ? undefined
            : findPendingLidoTransaction({ deployment, transactions, kind });
    const pendingTransactionTxid = pendingTransaction?.txid;
    const trackedTxid = broadcast?.txid ?? pendingTransactionTxid ?? null;
    const isFollowingBroadcast = broadcast !== null;

    // The pending transaction leaves the account's pending ones the moment it is mined, so it is
    // kept as the broadcast to follow: the flow then ends on its completion instead of offering
    // the same action again.
    useEffect(() => {
        if (isFollowingBroadcast || pendingTransactionTxid === undefined) {
            return;
        }

        setBroadcast({ txid: pendingTransactionTxid, amount: '' });
    }, [isFollowingBroadcast, pendingTransactionTxid]);

    const tracking = useEvmPendingTxStatus(account, trackedTxid, PURPOSE_BY_KIND[kind]);
    const transaction = tracking.transaction ?? null;

    // A replacement only shares the nonce. It completes the flow when it is the same Lido call, as
    // a sped up transaction is, and fails it otherwise. The purpose cannot tell: a cancellation
    // reads as an unknown call, and so does a stake. Amounts are not compared.
    const isReplacedByOtherCall =
        deployment !== null &&
        transaction !== null &&
        transaction.txid !== trackedTxid &&
        getAccountTransactionLidoKind({ deployment, transaction }) !== kind;
    const status =
        tracking.status === 'confirmed' && isReplacedByOtherCall ? 'failed' : tracking.status;
    const pendingTxid = status === 'pending' ? (transaction?.txid ?? trackedTxid) : null;

    // What a mined transaction changed is read from the contracts, so those reads start over.
    useEffect(() => {
        if (pendingTxid === null) {
            return undefined;
        }

        return () => {
            void queryClient.invalidateQueries({
                queryKey: commonQueryKeys.lidoWithdrawalRequests(accountKey),
            });
            void queryClient.invalidateQueries({
                queryKey: commonQueryKeys.lidoWithdrawalAllowance(accountKey),
            });
        };
    }, [pendingTxid, accountKey, queryClient]);

    useEffect(() => {
        if (status !== 'failed') {
            return;
        }

        setErrorId('TR_EARN_YIELD_ERROR_TRANSACTION_FAILED');
        setBroadcast(null);
    }, [status]);

    const mutation = useMutation({
        // A paid action runs once: a failure is reported, never tried again on its own.
        retry: false,
        mutationFn: async (params: SubmitLidoTransactionParams) => {
            setErrorId(null);

            // Part of the mutation, so the flow reads as submitting while the device gets ready.
            if (!(await ensureDeviceReady())) {
                return undefined;
            }

            return dispatch(submitLidoTransactionThunk({ account, kind, ...params })).unwrap();
        },
        onSuccess: (result, { amount }) => {
            if (result?.status === 'sent') {
                setBroadcast({ txid: result.txid, amount });
            }

            if (result?.status === 'failed') {
                setErrorId(ERROR_ID_BY_FAILURE_REASON[result.reason]);
            }
        },
        onError: () => setErrorId('TR_EARN_YIELD_ERROR_GENERIC'),
    });

    const submit = async (params: SubmitLidoTransactionParams) => {
        // The state of the mutation reaches the button a render after the click, and a second
        // submit must not open a second review in between.
        if (isSubmittingRef.current) {
            return;
        }

        isSubmittingRef.current = true;
        // The failure is reported by the mutation.
        await mutation.mutateAsync(params).catch(() => undefined);
        isSubmittingRef.current = false;
    };

    const openTxDetail = (txid: string) => {
        dispatch(
            openModal({
                type: 'transaction-detail',
                txid,
                descriptor: account.descriptor,
                symbol: account.symbol,
                deviceState: account.deviceState,
                flow: 'detail',
                showCancelButton: true,
            }),
        );
    };

    return {
        submit,
        isSubmitting: mutation.isPending,
        broadcast,
        pendingTxid,
        status,
        isConfirmed: broadcast !== null && status === 'confirmed',
        errorId,
        resetBroadcast: () => setBroadcast(null),
        transaction,
        openTxDetail,
    };
};
