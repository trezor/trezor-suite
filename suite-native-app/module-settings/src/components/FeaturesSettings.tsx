import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { useAtomValue } from 'jotai';

import { type DeviceRootState } from '@suite-common/device';
import { selectIsSuiteSyncFeatureAvailable } from '@suite-common/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { TitledSection } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    SettingsStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { isDevUtilsEnabledAtom } from '@suite-native/storage';

import { AppSettingsCardWithIconLayout } from './AppSettingsCardWithIconLayout';
import { useSettingsNavigateTo } from '../navigation/useSettingsNavigateTo';

type FeaturesSettingsProps = {
    deviceKey: DeviceKey | undefined;
};

export const FeaturesSettings = ({ deviceKey }: FeaturesSettingsProps) => {
    const isDevUtilsEnabled = useAtomValue(isDevUtilsEnabledAtom);
    const hasDiscovery = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );
    const isSuiteSyncFeatureAvailable = useSelector(selectIsSuiteSyncFeatureAvailable);

    const navigation = useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes>>();
    const navigateTo = useSettingsNavigateTo();

    return (
        <TitledSection title={<Translation id="moduleSettings.items.features.title" />}>
            {isDevUtilsEnabled && (
                <AppSettingsCardWithIconLayout
                    icon="circleDashed"
                    title={<Translation id="moduleSettings.items.features.devUtils.title" />}
                    subtitle={<Translation id="moduleSettings.items.features.devUtils.subtitle" />}
                    onPress={() => navigation.navigate(RootStackRoutes.DevUtils)}
                    testID="@settings/dev-utils"
                />
            )}
            <AppSettingsCardWithIconLayout
                icon="eject"
                title={<Translation id="moduleSettings.items.features.ejectWallets.title" />}
                subtitle={<Translation id="moduleSettings.items.features.ejectWallets.subtitle" />}
                onPress={() => navigateTo(SettingsStackRoutes.SettingsViewOnly)}
                testID="@settings/eject-wallets"
            />
            <AppSettingsCardWithIconLayout
                icon="coins"
                title={<Translation id="moduleSettings.items.features.networks.title" />}
                subtitle={<Translation id="moduleSettings.items.features.networks.subtitle" />}
                onPress={() => navigateTo(SettingsStackRoutes.SettingsNetworks)}
                isDisabled={hasDiscovery}
                testID="@settings/coin-enabling"
            />
            {isSuiteSyncFeatureAvailable && (
                <AppSettingsCardWithIconLayout
                    icon="arrowsClockwise"
                    title={<Translation id="moduleSettings.items.features.suiteSync.title" />}
                    subtitle={<Translation id="moduleSettings.items.features.suiteSync.subtitle" />}
                    onPress={() => navigateTo(SettingsStackRoutes.SettingsSuiteSync)}
                    testID="@settings/suite-sync"
                />
            )}
            <AppSettingsCardWithIconLayout
                icon="shield"
                title={<Translation id="moduleSettings.items.features.security.title" />}
                subtitle={<Translation id="moduleSettings.items.features.security.subtitle" />}
                onPress={() => navigateTo(SettingsStackRoutes.SettingsSecurity)}
                testID="@settings/security"
            />
            <AppSettingsCardWithIconLayout
                icon="shieldWarning"
                title={<Translation id="moduleSettings.items.features.advanced.title" />}
                subtitle={<Translation id="moduleSettings.items.features.advanced.subtitle" />}
                onPress={() => navigateTo(SettingsStackRoutes.SettingsAdvanced)}
                testID="@settings/advanced"
            />
            <AppSettingsCardWithIconLayout
                icon="atom"
                title={<Translation id="moduleSettings.items.features.experimental.title" />}
                subtitle={<Translation id="moduleSettings.items.features.experimental.subtitle" />}
                onPress={() => navigateTo(SettingsStackRoutes.SettingsExperimental)}
                testID="@settings/experimental"
            />
        </TitledSection>
    );
};
