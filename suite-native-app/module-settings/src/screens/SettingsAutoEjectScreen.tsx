import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { Translation } from '@suite-native/intl';
import { DynamicScreenHeader, Screen } from '@suite-native/navigation';

import { DevicesManagement } from '../components/EjectWallets/DevicesManagement';

export const SettingsAutoEjectScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <Screen
            header={
                <DynamicScreenHeader
                    title={<Translation id="moduleSettings.viewOnly.autoEject.title" />}
                    subtitle={<Translation id="moduleSettings.viewOnly.autoEject.subtitle" />}
                />
            }
        >
            <DevicesManagement selectedDeviceKey={selectedDeviceKey} />
        </Screen>
    );
};
