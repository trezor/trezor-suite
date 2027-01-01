import { type AnalyticsDep, events } from '@suite-common/analytics';
import { err, ok } from '@trezor/type-utils';

import { type ReferralApiFetchDep } from './api/createReferralApiFetch';
import { type ObtainReferralKeyDep } from './createObtainReferralKey';
import { referAFriendActions } from './referAFriendSlice';
import {
    type DeviceIdParams,
    type GetReferralStandardWalletDep,
    type ReferralActionResult,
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

export type LeaveReferralProgram = (params: DeviceIdParams) => Promise<ReferralActionResult>;

export type LeaveReferralProgramDep = { leaveReferralProgram: LeaveReferralProgram };

/**
 * The code stops working at checkout, vouchers already issued stay on the backend.
 * Locally, the key and the link are forgotten, rejoining requires a new derivation.
 */
export const createLeaveReferralProgram =
    (deps: LeaveReferralProgramDeps): LeaveReferralProgram =>
    async ({ deviceId }) => {
        const standardWallet = deps.getReferralStandardWallet(deviceId);

        if (standardWallet === null) return err(standardWalletUnavailableError);

        const { walletDescriptor } = standardWallet;

        deps.dispatch(
            referAFriendActions.pendingActionStarted({ walletDescriptor, pendingAction: 'leave' }),
        );

        const keyResult = await deps.obtainReferralKey(standardWallet);
        const leaveResult = keyResult.success
            ? await deps.referralApiFetch({
                  method: 'POST',
                  endpoint: 'v1/account/leave',
                  referralKey: keyResult.payload,
              })
            : keyResult;

        deps.dispatch(referAFriendActions.pendingActionFinished({ walletDescriptor }));

        if (!leaveResult.success) return leaveResult;

        deps.removeReferralKeyFromSession(walletDescriptor);

        deps.dispatch(referAFriendActions.removeReferralWallet({ walletDescriptor }));

        deps.analytics.report({
            type: events.promoReferAFriendEvent.name,
            payload: { action: 'leave' },
        });

        return ok(undefined);
    };

export const injectLeaveReferralProgram = (services: {
    referAFriend: LeaveReferralProgramDep;
}): LeaveReferralProgramDep => ({
    leaveReferralProgram: services.referAFriend.leaveReferralProgram,
});
