import {
    type StakingAccount,
    StakingAdapterError,
    type StakingBroadcastResult,
    type StakingPendingTransaction,
    type StakingProductErrorCode,
} from '@suite-common/earn-staking-common';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import { type StaticSessionId, asCoinSymbol } from '@trezor/connect-common';

export type PushStakingTransactionDep = GetTrezorBlockchainDep<'pushTransaction'>;

export type StakingPushFailure = {
    code: string;
    message: string;
};

/**
 * What a kit makes of a refused push: the txid when the node already holds the transaction, the
 * code the step fails with when the kit knows the reason, or null for the backend's own code.
 */
export type StakingPushFailureResolution =
    { txid: string } | { code: StakingProductErrorCode } | null;

export type PushStakingTransactionParams = {
    account: StakingAccount;
    serializedTx: string;
    /** The backend identity; undefined for a network whose legacy push sent none. */
    identity: StaticSessionId | undefined;
    isMevProtectionEnabled: boolean;
    getPendingTransaction: () => StakingPendingTransaction | null;
    resolveFailure?: (failure: StakingPushFailure) => StakingPushFailureResolution;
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

const getResolvedTxid = (
    failure: StakingPushFailure,
    resolveFailure: PushStakingTransactionParams['resolveFailure'],
): string => {
    const resolution = resolveFailure?.(failure) ?? null;

    if (resolution !== null && 'txid' in resolution) {
        return resolution.txid;
    }

    throw new StakingAdapterError(resolution?.code ?? failure.code);
};

export const pushStakingTransaction = async (
    {
        account,
        serializedTx,
        identity,
        isMevProtectionEnabled,
        getPendingTransaction,
        resolveFailure,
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
        : getResolvedTxid(pushed.error, resolveFailure);

    const pendingTransaction = tryGetPendingTransaction(getPendingTransaction);

    return { txid, pendingTransaction };
};
