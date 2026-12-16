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
 * What a kit makes of a failed push: the txid when the transaction may still land (the node holds
 * it, or may have received it), the code the step fails with when the kit knows the reason, stale
 * when these bytes can never land so the step is prepared again, or null for the backend's own code.
 */
export type StakingPushFailureResolution =
    { txid: string } | { code: StakingProductErrorCode; isAccountStale?: boolean } | null;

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

    if (resolution === null) {
        throw new StakingAdapterError(failure.code);
    }

    if ('txid' in resolution) {
        return resolution.txid;
    }

    throw new StakingAdapterError(resolution.code, { isAccountStale: resolution.isAccountStale });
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
