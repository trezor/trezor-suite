import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';

import { type DeviceRootState, acquireDeviceThunk, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProp = NativeStackNavigationProp<AuthorizeDeviceStackParamList>;

export const useInitiateThpConnection = (deviceKey: DeviceKey | undefined) => {
    const navigation = useNavigation<NavigationProp>();
    const { dispatch } = useServices(injectDispatch);

    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    const initiateThpConnection = () => {
        // Navigate as soon as the action is called, do not wait for deviceConnectionMiddleware to
        // do that. In addition to better UX, this also prevents the current screen from multiplying
        // in the navigation stack and the invalidCode alert from reappearing once dismissed.
        navigation.replace(AuthorizeDeviceStackRoutes.ThpConfirmation);
        dispatch(acquireDeviceThunk({ requestedDevice: device }));
    };

    return {
        initiateThpConnection,
    };
};
