import { createNativeStackNavigator } from '@react-navigation/native-stack';

import {
    type SettingsStackParamList,
    SettingsStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';
import { SettingsTradingLocationScreen } from '@suite-native/trading-residence';

import { NetworkBackendsScreen } from '../screens/NetworkBackendsScreen';
import { SettingsAdvancedScreen } from '../screens/SettingsAdvancedScreen';
import { SettingsAppLogScreen } from '../screens/SettingsAppLogScreen';
import { SettingsAutoEjectScreen } from '../screens/SettingsAutoEjectScreen';
import { SettingsDustPhishingScreen } from '../screens/SettingsDustPhishingScreen';
import { SettingsExperimentalScreen } from '../screens/SettingsExperimentalScreen';
import { SettingsNetworksScreen } from '../screens/SettingsNetworksScreen';
import { SettingsPreferencesScreen } from '../screens/SettingsPreferencesScreen';
import { SettingsPrivacyScreen } from '../screens/SettingsPrivacyScreen';
import { SettingsSecurityScreen } from '../screens/SettingsSecurityScreen';
import { SettingsSuiteSyncScreen } from '../screens/SettingsSuiteSyncScreen';
import { SettingsSupportScreen } from '../screens/SettingsSupportScreen';
import { SettingsTradingScreen } from '../screens/SettingsTradingScreen';
import { TurnOffDeviceAuthenticityCheckScreen } from '../screens/TurnOffDeviceAuthenticityCheckScreen';
import { TurnOffFirmwareAuthenticityCheckScreen } from '../screens/TurnOffFirmwareAuthenticityCheckScreen';

const SettingsStack = createNativeStackNavigator<SettingsStackParamList>();

export const SettingsStackNavigator = () => (
    <SettingsStack.Navigator screenOptions={stackNavigationOptionsConfig}>
        <SettingsStack.Screen
            options={{ title: SettingsStackRoutes.SettingsPreferences }}
            name={SettingsStackRoutes.SettingsPreferences}
            component={SettingsPreferencesScreen}
        />
        <SettingsStack.Screen
            options={{ title: SettingsStackRoutes.SettingsPrivacy }}
            name={SettingsStackRoutes.SettingsPrivacy}
            component={SettingsPrivacyScreen}
        />
        <SettingsStack.Screen
            options={{ title: SettingsStackRoutes.SettingsViewOnly }}
            name={SettingsStackRoutes.SettingsViewOnly}
            component={SettingsAutoEjectScreen}
        />
        <SettingsStack.Screen
            options={{ title: SettingsStackRoutes.SettingsSupport }}
            name={SettingsStackRoutes.SettingsSupport}
            component={SettingsSupportScreen}
        />
        <SettingsStack.Screen
            options={{ title: SettingsStackRoutes.SettingsAppLog }}
            name={SettingsStackRoutes.SettingsAppLog}
            component={SettingsAppLogScreen}
        />
        <SettingsStack.Screen
            options={{ title: SettingsStackRoutes.SettingsNetworks }}
            name={SettingsStackRoutes.SettingsNetworks}
            component={SettingsNetworksScreen}
        />
        <SettingsStack.Screen
            name={SettingsStackRoutes.SettingsNetworkBackends}
            component={NetworkBackendsScreen}
        />
        <SettingsStack.Screen
            options={{ title: SettingsStackRoutes.SettingsSuiteSync }}
            name={SettingsStackRoutes.SettingsSuiteSync}
            component={SettingsSuiteSyncScreen}
        />
        <SettingsStack.Screen
            name={SettingsStackRoutes.SettingsSecurity}
            component={SettingsSecurityScreen}
        />
        <SettingsStack.Screen
            name={SettingsStackRoutes.SettingsAdvanced}
            component={SettingsAdvancedScreen}
        />
        <SettingsStack.Screen
            name={SettingsStackRoutes.SettingsDustPhishing}
            component={SettingsDustPhishingScreen}
        />
        <SettingsStack.Screen
            name={SettingsStackRoutes.SettingsExperimental}
            component={SettingsExperimentalScreen}
        />
        <SettingsStack.Screen
            name={SettingsStackRoutes.TurnOffFirmwareAuthenticityCheck}
            component={TurnOffFirmwareAuthenticityCheckScreen}
        />
        <SettingsStack.Screen
            name={SettingsStackRoutes.TurnOffDeviceAuthenticityCheck}
            component={TurnOffDeviceAuthenticityCheckScreen}
        />
        <SettingsStack.Screen
            options={{ title: SettingsStackRoutes.SettingsTradingLocation }}
            name={SettingsStackRoutes.SettingsTradingLocation}
            component={SettingsTradingLocationScreen}
        />
        <SettingsStack.Screen
            name={SettingsStackRoutes.SettingsTrading}
            component={SettingsTradingScreen}
        />
    </SettingsStack.Navigator>
);
