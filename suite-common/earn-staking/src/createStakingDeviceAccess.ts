import type { GetTrezorConnectPrivilegedDep } from '@trezor/connect-common';
import { getWeakRandomUUID } from '@trezor/utils';

export const STAKING_DEVICE_ACCESS_CANCEL_REASONS = ['tx-cancelled', 'tx-timeout'] as const;

export type StakingDeviceAccessCancelReason = (typeof STAKING_DEVICE_ACCESS_CANCEL_REASONS)[number];

export type RunStakingDeviceCall = <T>(callback: () => Promise<T>) => Promise<T>;

export type StakingDeviceAccessDeps = GetTrezorConnectPrivilegedDep & {
    runStakingDeviceCall: RunStakingDeviceCall;
};

/** @serviceContract */
export type StakingDeviceAccess = {
    /** Runs a Connect call on the device under a fresh call id, the callback's argument. */
    run: <T>(attemptId: string, callback: (callId: string) => Promise<T>) => Promise<T>;
    cancel: (attemptId: string, reason: StakingDeviceAccessCancelReason) => void;
};

// A cancel reaches Connect only for a call of the attempt that is on its way to the device, and
// only that call by its id: a callback still queued behind another device call has no call yet,
// and another Connect call running meanwhile is left be. Every call stays cancellable until it
// settles, also when calls of other attempts start or settle around it, as on desktop, where they
// overlap until Connect serializes them.
export const createStakingDeviceAccess = (deps: StakingDeviceAccessDeps): StakingDeviceAccess => {
    const attemptIdsByCallId = new Map<string, string>();

    return {
        run: (attemptId, callback) =>
            deps.runStakingDeviceCall(async () => {
                const callId = getWeakRandomUUID();

                attemptIdsByCallId.set(callId, attemptId);

                try {
                    return await callback(callId);
                } finally {
                    attemptIdsByCallId.delete(callId);
                }
            }),
        cancel: (attemptId, reason) => {
            attemptIdsByCallId.forEach((callAttemptId, callId) => {
                if (callAttemptId === attemptId) {
                    deps.getTrezorConnect().cancel({ reason, callId });
                }
            });
        },
    };
};
