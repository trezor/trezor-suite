import { type DeviceKey } from '@suite-common/suite-types';
import { TouchableSwitchRow } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { useDeviceAutoConnect } from '../hooks/useDeviceAutoConnect';

type AutoConnectCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const AutoConnectCard = ({ deviceKey }: AutoConnectCardProps) => {
    const { isAutoConnectEnabled, toggleAutoConnect } = useDeviceAutoConnect(deviceKey);

    return (
        <TouchableSwitchRow
            icon="trezorSafe5"
            accessibilityLabel="auto-connect"
            text={<Translation id="moduleDeviceSettings.autoConnect.title" />}
            description={<Translation id="moduleDeviceSettings.autoConnect.description" />}
            isChecked={isAutoConnectEnabled}
            onChange={toggleAutoConnect}
        />
    );
};
