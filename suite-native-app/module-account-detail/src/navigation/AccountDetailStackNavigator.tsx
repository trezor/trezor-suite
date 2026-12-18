import { createNativeStackNavigator } from '@react-navigation/native-stack';

import {
    type AccountDetailStackParamList,
    AccountDetailStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

import { AccountSettingsScreen } from '../screens/AccountSettingsScreen';

const AccountDetailStack = createNativeStackNavigator<AccountDetailStackParamList>();

export const AccountDetailStackNavigator = () => (
    <AccountDetailStack.Navigator screenOptions={stackNavigationOptionsConfig}>
        <AccountDetailStack.Screen
            name={AccountDetailStackRoutes.AccountSettings}
            component={AccountSettingsScreen}
        />
    </AccountDetailStack.Navigator>
);
