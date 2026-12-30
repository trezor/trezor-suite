import { createNativeStackNavigator } from '@react-navigation/native-stack';

import {
    type EarnStackParamList,
    EarnStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

import { EarnAssetScreen } from '../screens/earn/EarnAssetScreen';
import { EarnScreen } from '../screens/earn/EarnScreen';

const AccountsStack = createNativeStackNavigator<EarnStackParamList>();

export const EarnStackNavigator = () => (
    <AccountsStack.Navigator
        screenOptions={stackNavigationOptionsConfig}
        initialRouteName={EarnStackRoutes.Earn}
    >
        <AccountsStack.Screen
            options={{ title: EarnStackRoutes.Earn }}
            name={EarnStackRoutes.Earn}
            component={EarnScreen}
        />
        <AccountsStack.Screen
            options={{ title: EarnStackRoutes.EarnAsset }}
            name={EarnStackRoutes.EarnAsset}
            component={EarnAssetScreen}
        />
    </AccountsStack.Navigator>
);
