import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectIsThpDevice,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { DynamicScreenHeader, Screen } from '@suite-native/navigation';

import { AutoConnectCard } from '../components/AutoConnectCard';
import { ForgetDeviceCard } from '../components/ForgetDeviceCard';

export const DeviceConnectionScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isThpDevice = useSelector((state: DeviceRootState) =>
        selectIsThpDevice(state, selectedDeviceKey),
    );

    return (
        <Screen
            header={
                <DynamicScreenHeader
                    title={<Translation id="moduleDeviceSettings.connection.title" />}
                    closeActionType="back"
                />
            }
        >
            <VStack spacing="sp16">
                {isThpDevice && <AutoConnectCard deviceKey={selectedDeviceKey} />}
                <ForgetDeviceCard />
            </VStack>
        </Screen>
    );
};
