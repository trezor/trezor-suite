import {
    type StakingAccount,
    StakingAdapterError,
    type StakingBroadcastResult,
    type StakingPendingTransaction,
} from '@suite-common/earn-staking-common';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import { type StaticSessionId, asCoinSymbol } from '@trezor/connect-common';

export type PushStakingTransactionDep = GetTrezorBlockchainDep<'pushTransaction'>;

export type StakingPushFailure = {
    code: string;
    message: string;
};

/**
 * What a kit makes of a failed push: the txid when the transaction may still land (the node holds
 * it, or may have received it), the code the step fails with when the kit knows the reason, or null
 * for the backend's own code.
 */
export type StakingPushRecovery = { txid: string } | { code: string } | null;

export type PushStakingTransactionParams = {
    account: StakingAccount;
    serializedTx: string;
    /** The backend identity; undefined for a network whose legacy push sent none. */
    identity: StaticSessionId | undefined;
    isMevProtectionEnabled: boolean;
    getPendingTransaction: () => StakingPendingTransaction | null;
    recoverFailure?: (
        failure: StakingPushFailure,
    ) => StakingPushRecovery | Promise<StakingPushRecovery>;
};

const tryGetPendingTransaction = (
    getPendingTransaction: PushStakingTransactionParams['getPendingTransaction'],
): StakingPendingTransaction | null => {
    try {
        return getPendingTransaction();
    } catch {
        return null;
    }
};

const getRecoveredTxid = async (
    failure: StakingPushFailure,
    recoverFailure: PushStakingTransactionParams['recoverFailure'],
): Promise<string> => {
    const recovery = (await recoverFailure?.(failure)) ?? null;

    if (recovery !== null && 'txid' in recovery) {
        return recovery.txid;
    }

    throw new StakingAdapterError(recovery?.code ?? failure.code);
};

export const pushStakingTransaction = async (
    {
        account,
        serializedTx,
        identity,
        isMevProtectionEnabled,
        getPendingTransaction,
        recoverFailure,
    }: PushStakingTransactionParams,
    deps: PushStakingTransactionDep,
): Promise<StakingBroadcastResult> => {
    const pushed = await deps.getTrezorBlockchain().pushTransaction({
        tx: serializedTx,
        coin: asCoinSymbol(account.symbol),
        ...(identity === undefined ? {} : { identity }),
        disableAlternativeRPC: !isMevProtectionEnabled,
    });

    const txid = pushed.success
        ? pushed.payload.txid
        : await getRecoveredTxid(pushed.error, recoverFailure);

    const pendingTransaction = tryGetPendingTransaction(getPendingTransaction);

    return { txid, pendingTransaction };
};
