import { useSelector } from 'react-redux';

import { useNetInfo } from '@react-native-community/netinfo';

import { type DeviceKey } from '@suite-common/suite-types';
import { selectIsOnboardingFinished } from '@suite-native/settings';

import { useIsFwRevisionCheckOfflineError } from './useIsFwRevisionCheckOfflineError';

export const useIsOfflineBannerVisible = (deviceKey: DeviceKey | undefined) => {
    const isOnboardingFinished = useSelector(selectIsOnboardingFinished);
    const { isInternetReachable } = useNetInfo();
    const isReachable = isInternetReachable ?? true;
    const isFwRevisionCheckOfflineError = useIsFwRevisionCheckOfflineError(deviceKey);

    return (!isReachable || isFwRevisionCheckOfflineError) && isOnboardingFinished;
};
