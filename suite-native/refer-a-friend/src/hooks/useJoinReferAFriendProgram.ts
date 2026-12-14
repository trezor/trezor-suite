import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectDeviceId } from '@suite-common/device';
import { joinReferralProgramThunk } from '@suite-common/refer-a-friend';
import { type DeviceKey } from '@suite-common/suite-types';
import { useDeviceReadyEvents } from '@suite-native/device-authorization';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import {
    ReferAFriendStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProps = StackNavigationProps<RootStackParamList, RootStackRoutes>;

export const useJoinReferAFriendProgram = (deviceKey: DeviceKey | undefined) => {
    const navigation = useNavigation<NavigationProps>();
    const { waitForDevice } = useDeviceReadyEvents();
    const { dispatch } = useServices(injectDispatch);

    // The caller passes the device selected when the join starts. The guard of
    // JoinReferAFriendStack, which opens right below, waits for the device selected at that
    // moment, so waitForDevice() resolves for the device this `deviceId` was read from.
    const deviceId = useSelector((state: DeviceRootState) => selectDeviceId(state, deviceKey));

    return async () => {
        if (!deviceId) {
            return;
        }

        navigation.navigate(RootStackRoutes.ReferAFriendStack, {
            screen: ReferAFriendStackRoutes.JoinReferAFriendStack,
        });

        const isDeviceReady = await waitForDevice();
        if (!isDeviceReady) {
            return false;
        }

        await requestPrioritizedDeviceAccess(() =>
            dispatch(joinReferralProgramThunk({ deviceId })),
        );

        navigation.goBack();
    };
};
