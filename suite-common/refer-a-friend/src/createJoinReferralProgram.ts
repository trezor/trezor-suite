import { type AnalyticsDep, events } from '@suite-common/analytics';
import { err } from '@trezor/type-utils';

import { type ObtainReferralKeyDep } from './createObtainReferralKey';
import { type SyncReferralAccountDep } from './createSyncReferralAccount';
import { referAFriendActions } from './referAFriendSlice';
import {
    type GetReferralStandardWalletDep,
    type ReferralAction,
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

/**
 * "Join program" click is the terms consent. An account created elsewhere (another computer,
 * reinstall) is only loaded, nothing is created again.
 */
export const createJoinReferralProgram =
    (deps: JoinReferralProgramDeps): ReferralAction =>
    async ({ deviceId }) => {
        const standardWallet = deps.getReferralStandardWallet(deviceId);

        if (standardWallet === null) return err(standardWalletUnavailableError);

        const { walletDescriptor } = standardWallet;

        deps.dispatch(
            referAFriendActions.pendingActionStarted({ walletDescriptor, pendingAction: 'join' }),
        );

        try {
            const keyResult = await deps.obtainReferralKey(standardWallet);

            if (!keyResult.success) {
                if (
                    keyResult.error.code !== undefined &&
                    JOIN_CANCELLATION_CODES.includes(keyResult.error.code)
                ) {
                    deps.analytics.report({
                        type: events.promoReferAFriendEvent.name,
                        payload: { action: 'cancel-join' },
                    });
                }

                return keyResult;
            }

            return await deps.syncReferralAccount({
                walletDescriptor,
                referralKey: keyResult.payload,
                mode: 'join',
                onReferralLinkAvailable: () =>
                    deps.analytics.report({
                        type: events.promoReferAFriendEvent.name,
                        payload: { action: 'join' },
                    }),
            });
        } finally {
            deps.dispatch(referAFriendActions.pendingActionFinished({ walletDescriptor }));
        }
    };
