import { useSelector } from 'react-redux';

import { useTranslation } from '@suite/intl';
import { selectDeviceId } from '@suite-common/device';
import { type ReferralAction, injectReferAFriend } from '@suite-common/refer-a-friend';
import { notificationsActions } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const useReferralActions = () => {
    const deviceId = useSelector(selectDeviceId);

    const { dispatch, referAFriend } = useServices(injectDispatch, injectReferAFriend);
    const { translationString } = useTranslation();

    const runReferralAction = async (action: ReferralAction) => {
        if (typeof deviceId !== 'string') return;

        const result = await action({ deviceId });

        if (!result.success) {
            dispatch(
                notificationsActions.addToast({
                    type: 'error',
                    error:
                        result.error.message ||
                        result.error.code ||
                        translationString('TR_REFERRAL_ERROR_GENERIC'),
                }),
            );
        }
    };

    return {
        join: () => runReferralAction(referAFriend.joinReferralProgram),
        deriveKey: () => runReferralAction(referAFriend.deriveReferralKey),
        leave: () => runReferralAction(referAFriend.leaveReferralProgram),
    };
};
