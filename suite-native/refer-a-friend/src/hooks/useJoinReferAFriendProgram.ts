import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDeviceId,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { joinReferralProgramThunk } from '@suite-common/refer-a-friend';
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

export const useJoinReferAFriendProgram = () => {
    const navigation = useNavigation<NavigationProps>();
    const { waitForDevice } = useDeviceReadyEvents();
    const { dispatch } = useServices(injectDispatch);

    // TODO(device-key): Name the device the join was started for and wait for that device; the
    // selection can change during waitForDevice(), but `deviceId` stays from the render.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceId = useSelector((state: DeviceRootState) =>
        selectDeviceId(state, selectedDeviceKey),
    );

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
