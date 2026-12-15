import { TorSettings } from '@suite/tor-web';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { SettingsGeneral, useSelector } from '@trezor/suite';

export const WebSettingsGeneralPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return <SettingsGeneral deviceKey={selectedDeviceKey} torSettings={<TorSettings />} />;
};
