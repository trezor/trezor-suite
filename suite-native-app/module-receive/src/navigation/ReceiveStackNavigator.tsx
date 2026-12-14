import { useSelector } from 'react-redux';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { ReceiveTokenMetadataProvider } from '@suite-common/receive';
import {
    type ReceiveStackParamList,
    ReceiveStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

import { ReceiveAddressVerificationStackNavigator } from './ReceiveAddressVerificationStackNavigator';
import { ReceiveAccountsScreen } from '../screens/ReceiveAccountsScreen';
import { ReceiveAddressDetailScreen } from '../screens/ReceiveAddressDetailScreen';
import { ReceiveAddressListScreen } from '../screens/ReceiveAddressListScreen';
import { ReceiveCrossroadsScreen } from '../screens/ReceiveCrossroadsScreen';
import { ReceiveDiscoveryScreen } from '../screens/ReceiveDiscoveryScreen';
import { ReceiveFreshAddressScreen } from '../screens/ReceiveFreshAddressScreen';

const ReceiveStack = createNativeStackNavigator<ReceiveStackParamList>();

const ReceiveStackScreens = () => (
    <ReceiveStack.Navigator
        initialRouteName={ReceiveStackRoutes.ReceiveAccounts}
        screenOptions={stackNavigationOptionsConfig}
    >
        <ReceiveStack.Screen
            name={ReceiveStackRoutes.ReceiveCrossroads}
            component={ReceiveCrossroadsScreen}
        />
        <ReceiveStack.Screen
            name={ReceiveStackRoutes.ReceiveDiscovery}
            component={ReceiveDiscoveryScreen}
        />
        <ReceiveStack.Screen
            name={ReceiveStackRoutes.ReceiveAccounts}
            component={ReceiveAccountsScreen}
        />
        <ReceiveStack.Screen
            name={ReceiveStackRoutes.ReceiveAddress}
            component={ReceiveFreshAddressScreen}
        />
        <ReceiveStack.Screen
            name={ReceiveStackRoutes.ReceiveAddressVerification}
            component={ReceiveAddressVerificationStackNavigator}
        />
        <ReceiveStack.Screen
            name={ReceiveStackRoutes.ReceiveAddressList}
            component={ReceiveAddressListScreen}
        />
        <ReceiveStack.Screen
            name={ReceiveStackRoutes.ReceiveAddressDetail}
            component={ReceiveAddressDetailScreen}
        />
    </ReceiveStack.Navigator>
);

export const ReceiveStackNavigator = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <ReceiveTokenMetadataProvider deviceKey={selectedDeviceKey}>
            <ReceiveStackScreens />
        </ReceiveTokenMetadataProvider>
    );
};
