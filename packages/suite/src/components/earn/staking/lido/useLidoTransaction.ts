import { useEffect, useRef, useState } from 'react';

import { type TranslationKey } from '@suite/intl';
import { openModal } from '@suite/modal';
import {
    discardStakingSessionThunk,
    getStakingSessionKey,
    selectStakingSession,
    stakingActions,
    trackStakingStepConfirmationThunk,
} from '@suite-common/earn-staking';
import { commonQueryKeys, useMutation, useQueryClient } from '@suite-common/react-query';
import {
    type EvmPendingTxStatus,
    type LidoTransactionKind,
    findPendingLidoTransaction,
    getAccountTransactionLidoKind,
    selectAccountTransactions,
    useEvmPendingTxStatus,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import {
    type EvmTransactionPurpose,
    fromWei,
    getLidoDeployment,
} from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type LidoTransactionInput,
    type SubmitLidoTransactionFailureReason,
    submitLidoTransactionThunk,
} from '#src/actions/wallet/lido/submitLidoTransactionThunk';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useDeviceReadyGuardWithToast } from '#src/hooks/wallet/useDeviceReadyGuardWithToast';
import { getLidoStepTracking } from '#src/selectors/wallet/lidoSelectors';
import { getLidoOperation, getLidoProductId } from '#src/utils/wallet/lido';

const ERROR_ID_BY_FAILURE_REASON: Record<SubmitLidoTransactionFailureReason, TranslationKey> = {
    'fee-estimation-failed': 'TR_EARN_YIELD_ERROR_FEE_ESTIMATION',
    'insufficient-balance': 'TR_NOT_ENOUGH_FUNDS',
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
    nonce?: number;
    sessionId?: string;
    // Empty for a transaction found pending on the account, whose amount was entered elsewhere.
    amount: string;
};

type UseLidoTransactionParams = {
    account: Account;
    kind: LidoTransactionKind;
};

export type LidoTransaction = {
    submit: (params: LidoTransactionInput) => Promise<void>;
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
    const submission = useRef<AbortController | null>(null);
    const accountKey = account.key;
    const deployment = getLidoDeployment(account.symbol);
    const transactions = useSelector(state => selectAccountTransactions(state, accountKey));

    const sessionKey = getStakingSessionKey({
        accountKey,
        productId: getLidoProductId(account.symbol),
        operation: getLidoOperation(kind),
    });
    const session = useSelector(state => selectStakingSession(state, sessionKey));
    const { trackedStep, recovered, replacement } = getLidoStepTracking({
        session,
        kind,
        transactions,
        broadcast,
    });
    const awaiting = trackedStep?.status === 'awaiting' ? trackedStep : null;
    const pendingTransaction =
        deployment && !broadcast && !awaiting
            ? findPendingLidoTransaction({ deployment, transactions, kind })
            : undefined;
    const pendingTransactionTxid = awaiting?.txid ?? recovered?.txid ?? pendingTransaction?.txid;
    const trackedTxid = broadcast?.txid ?? pendingTransactionTxid ?? null;
    const sessionId = session?.id;
    const nonce =
        awaiting?.nonce ??
        recovered?.ethereumSpecific?.nonce ??
        pendingTransaction?.ethereumSpecific?.nonce;

    useEffect(() => () => submission.current?.abort(), [accountKey, kind]);

    // Keep following a pending transaction after it leaves the account's pending list.
    // Only the engine's own transaction can inherit its eventual result.
    useEffect(() => {
        if (broadcast || pendingTransactionTxid === undefined) return;

        setBroadcast({
            txid: pendingTransactionTxid,
            amount: '',
            sessionId: awaiting ? sessionId : undefined,
            nonce,
        });
    }, [broadcast, pendingTransactionTxid, awaiting, sessionId, nonce]);

    useEffect(() => {
        if (!recovered || !sessionId) return;

        // The account already knows the signed transaction. It must not be offered for retry.
        submission.current?.abort();
        dispatch(discardStakingSessionThunk({ sessionKey, sessionId }));
        setErrorId(null);
    }, [dispatch, recovered, sessionKey, sessionId]);

    useEffect(() => {
        if (!awaiting || !replacement || !deployment) return;

        const step = { sessionKey, stepId: awaiting.id };
        dispatch(
            stakingActions.stepReplacementBroadcast({
                ...step,
                txid: replacement.txid,
                isCancellation:
                    getAccountTransactionLidoKind({ deployment, transaction: replacement }) !==
                    kind,
            }),
        );
        dispatch(trackStakingStepConfirmationThunk(step));
    }, [dispatch, awaiting, replacement, sessionKey, deployment, kind]);

    // The engine owns confirmation for live sessions. Only poll the history for a broadcast
    // rediscovered without its session, e.g. after restarting Suite.
    const tracking = useEvmPendingTxStatus(
        account,
        trackedStep ? null : trackedTxid,
        PURPOSE_BY_KIND[kind],
        broadcast?.nonce,
    );
    const txid =
        trackedStep?.status === 'awaiting'
            ? (trackedStep.replacements.at(-1)?.txid ?? trackedStep.txid)
            : trackedStep?.txid;
    const transaction = trackedStep
        ? (transactions.find(tx => tx.txid === txid) ?? null)
        : (tracking.transaction ?? null);
    const isReplacedByOtherCall =
        deployment !== null &&
        transaction !== null &&
        transaction.txid !== trackedTxid &&
        getAccountTransactionLidoKind({ deployment, transaction }) !== kind;
    const getStatus = (): EvmPendingTxStatus | null => {
        if (trackedStep?.status === 'awaiting') return 'pending';
        if (trackedStep?.status === 'failed') return 'failed';
        const status = trackedStep?.status === 'done' ? 'confirmed' : tracking.status;

        return status === 'confirmed' && isReplacedByOtherCall ? 'failed' : status;
    };
    const status = getStatus();
    const pendingTxid = status === 'pending' ? (txid ?? transaction?.txid ?? trackedTxid) : null;

    // A broadcast can already be mined when it returns, without a pending render in between.
    useEffect(() => {
        if (status !== 'confirmed' && status !== 'failed') return;

        void queryClient.invalidateQueries({
            queryKey: commonQueryKeys.lidoWithdrawalRequests(accountKey),
        });
        void queryClient.invalidateQueries({
            queryKey: commonQueryKeys.lidoWithdrawalAllowance(accountKey),
        });
    }, [status, accountKey, queryClient]);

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
        mutationFn: async (params: LidoTransactionInput) => {
            const signal = submission.current?.signal;
            if (!signal || signal.aborted) return undefined;

            setErrorId(null);

            // Part of the mutation, so the flow reads as submitting while the device gets ready.
            if (!(await ensureDeviceReady()) || signal.aborted) {
                return undefined;
            }

            const result = await dispatch(
                submitLidoTransactionThunk({ account, kind, ...params }, { signal }),
            );

            if (submitLidoTransactionThunk.fulfilled.match(result)) return result.payload;

            return result.meta.aborted
                ? undefined
                : ({ status: 'failed', reason: 'unknown' } as const);
        },
        onSuccess: (result, { amount }) => {
            if (result?.status === 'sent') {
                setBroadcast({
                    txid: result.txid,
                    nonce: result.nonce,
                    sessionId: result.sessionId,
                    amount: fromWei(amount).toEther('bignumber').toFixed(),
                });
            }

            if (result?.status === 'failed') {
                setErrorId(ERROR_ID_BY_FAILURE_REASON[result.reason]);
                void queryClient.invalidateQueries({
                    queryKey: commonQueryKeys.lidoWithdrawalAllowance(accountKey),
                });
                void queryClient.invalidateQueries({
                    queryKey: commonQueryKeys.lidoWithdrawalRequests(accountKey),
                });
                void queryClient.invalidateQueries({
                    queryKey: commonQueryKeys.lidoStakeLimit(accountKey),
                });
            }
        },
        onError: () => setErrorId('TR_EARN_YIELD_ERROR_GENERIC'),
    });

    const submit = async (params: LidoTransactionInput) => {
        // The state of the mutation reaches the button a render after the click, and a second
        // submit must not open a second review in between.
        if (submission.current) {
            return;
        }

        submission.current = new AbortController();
        // The failure is reported by the mutation.
        await mutation.mutateAsync(params).catch(() => undefined);
        submission.current = null;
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
