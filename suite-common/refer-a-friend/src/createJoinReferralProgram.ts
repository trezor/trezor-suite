import { type AnalyticsDep, events } from '@suite-common/analytics';
import { err } from '@trezor/type-utils';

import { type ObtainReferralKeyDep } from './createObtainReferralKey';
import { type SyncReferralAccountDep } from './createSyncReferralAccount';
import { referAFriendActions } from './referAFriendSlice';
import {
    type DeviceIdParams,
    type GetReferralStandardWalletDep,
    type ReferralActionResult,
    type ReferralDispatchDep,
    standardWalletUnavailableError,
} from './referralAction';

const JOIN_CANCELLATION_CODES = [
    'Failure_ActionCancelled',
    'Failure_PinCancelled',
    'Method_Cancel',
];

export type JoinReferralProgramDeps = ReferralDispatchDep &
    GetReferralStandardWalletDep &
    ObtainReferralKeyDep &
    SyncReferralAccountDep &
    AnalyticsDep;

export type JoinReferralProgram = (params: DeviceIdParams) => Promise<ReferralActionResult>;

export type JoinReferralProgramDep = { joinReferralProgram: JoinReferralProgram };

/**
 * "Join program" click is the terms consent. An account created elsewhere (another computer,
 * reinstall) is only loaded, nothing is created again.
 */
export const createJoinReferralProgram =
    (deps: JoinReferralProgramDeps): JoinReferralProgram =>
    async ({ deviceId }) => {
        const standardWallet = deps.getReferralStandardWallet(deviceId);

        if (standardWallet === null) return err(standardWalletUnavailableError);

        const { walletDescriptor } = standardWallet;

        deps.dispatch(
            referAFriendActions.pendingActionStarted({ walletDescriptor, pendingAction: 'join' }),
        );

        const keyResult = await deps.obtainReferralKey(standardWallet);

        if (
            !keyResult.success &&
            keyResult.error.code !== undefined &&
            JOIN_CANCELLATION_CODES.includes(keyResult.error.code)
        ) {
            deps.analytics.report({
                type: events.promoReferAFriendEvent.name,
                payload: { action: 'cancel-join' },
            });
        }

        const result = keyResult.success
            ? await deps.syncReferralAccount({
                  walletDescriptor,
                  referralKey: keyResult.payload,
                  mode: 'join',
                  onReferralLinkAvailable: () =>
                      deps.analytics.report({
                          type: events.promoReferAFriendEvent.name,
                          payload: { action: 'join' },
                      }),
              })
            : keyResult;

        deps.dispatch(referAFriendActions.pendingActionFinished({ walletDescriptor }));

        return result;
    };

export const injectJoinReferralProgram = (services: {
    referAFriend: JoinReferralProgramDep;
}): JoinReferralProgramDep => ({
    joinReferralProgram: services.referAFriend.joinReferralProgram,
});
