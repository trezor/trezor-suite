import { useSelector } from 'react-redux';

import {
    selectActiveReferralAccount,
    selectReferralProgramData,
    selectReferralRewards,
} from '@suite-common/refer-a-friend';
import { Translation } from '@suite-native/intl';
import { Screen, ScreenHeader } from '@suite-native/navigation';
import {
    ReferAFriendContentActive,
    ReferAFriendContentInactive,
    useReferAFriend,
} from '@suite-native/refer-a-friend';

export const ReferAFriendScreen = () => {
    const { isReferAFriendFeatureAvailable } = useReferAFriend();

    const programData = useSelector(selectReferralProgramData);
    const activeReferralAccount = useSelector(selectActiveReferralAccount);
    const referralRewards = useSelector(selectReferralRewards);

    if (!isReferAFriendFeatureAvailable || !programData || !referralRewards) {
        return null;
    }

    return (
        <Screen header={<ScreenHeader title={<Translation id="referAFriend.title" />} />}>
            {activeReferralAccount ? (
                <ReferAFriendContentActive
                    programData={programData}
                    activeReferralAccount={activeReferralAccount}
                    referralRewards={referralRewards}
                />
            ) : (
                <ReferAFriendContentInactive programData={programData} />
            )}
        </Screen>
    );
};
