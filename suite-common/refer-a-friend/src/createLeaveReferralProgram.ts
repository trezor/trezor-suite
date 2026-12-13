import { type AnalyticsDep, events } from '@suite-common/analytics';
import { err, ok } from '@trezor/type-utils';

import { type ReferralApiFetchDep } from './api/createReferralApiFetch';
import { type ObtainReferralKeyDep } from './createObtainReferralKey';
import { referAFriendActions } from './referAFriendSlice';
import {
    type GetReferralStandardWalletDep,
    type ReferralAction,
    type ReferralDispatchDep,
    type RemoveReferralKeyFromSessionDep,
    standardWalletUnavailableError,
} from './referralAction';

export type LeaveReferralProgramDeps = ReferralDispatchDep &
    GetReferralStandardWalletDep &
    ObtainReferralKeyDep &
    ReferralApiFetchDep &
    RemoveReferralKeyFromSessionDep &
    AnalyticsDep;

/**
 * The code stops working at checkout, vouchers already issued stay on the backend.
 * Locally, the key and the link are forgotten, rejoining requires a new derivation.
 */
export const createLeaveReferralProgram =
    (deps: LeaveReferralProgramDeps): ReferralAction =>
    async ({ deviceId }) => {
        const standardWallet = deps.getReferralStandardWallet(deviceId);

        if (standardWallet === null) return err(standardWalletUnavailableError);

        const { walletDescriptor } = standardWallet;

        deps.dispatch(
            referAFriendActions.pendingActionStarted({ walletDescriptor, pendingAction: 'leave' }),
        );

        try {
            const keyResult = await deps.obtainReferralKey(standardWallet);

            if (!keyResult.success) {
                return keyResult;
            }
            const leaveResult = await deps.referralApiFetch({
                method: 'POST',
                endpoint: 'v1/account/leave',
                referralKey: keyResult.payload,
            });

            if (!leaveResult.success) return leaveResult;
        } finally {
            deps.dispatch(referAFriendActions.pendingActionFinished({ walletDescriptor }));
        }

        deps.removeReferralKeyFromSession(walletDescriptor);

        deps.dispatch(referAFriendActions.removeReferralWallet({ walletDescriptor }));

        deps.analytics.report({
            type: events.promoReferAFriendEvent.name,
            payload: { action: 'leave' },
        });

        return ok(undefined);
    };
