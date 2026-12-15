import { useSelector } from 'react-redux';

import { type DeviceRootState, selectSelectedDeviceKey } from '@suite-common/device';
import {
    type AccountsRootState,
    type DiscoveryRootState,
    selectHasOnlyEmptyPortfolioTracker,
} from '@suite-common/wallet-core';
import { VStack } from '@suite-native/atoms';
import { selectAreGetTrezorPromoBannersDisabled } from '@suite-native/banners';
import { DeviceManagerScreenHeader } from '@suite-native/device-manager';
import { Screen } from '@suite-native/navigation';

import { AppTitleAndVersion } from '../components/AppTitleAndVersion';
import { ConnectionSettings } from '../components/ConnectionSettings';
import { FeaturesSettings } from '../components/FeaturesSettings';
import { GeneralSettings } from '../components/GeneralSettings';
import { GetTrezorCard } from '../components/GetTrezorCard';

export const SettingsScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const shouldShowEshopPromo = useSelector(
        (state: AccountsRootState & DeviceRootState & DiscoveryRootState) =>
            selectHasOnlyEmptyPortfolioTracker(state, selectedDeviceKey),
    );
    const areGetTrezorPromoBannersDisabled = useSelector(selectAreGetTrezorPromoBannersDisabled);

    return (
        <Screen header={<DeviceManagerScreenHeader deviceKey={selectedDeviceKey} />}>
            <VStack spacing="sp40">
                {shouldShowEshopPromo && !areGetTrezorPromoBannersDisabled && <GetTrezorCard />}
                <GeneralSettings />
                <FeaturesSettings deviceKey={selectedDeviceKey} />
                <ConnectionSettings />
                <AppTitleAndVersion />
            </VStack>
        </Screen>
    );
};
