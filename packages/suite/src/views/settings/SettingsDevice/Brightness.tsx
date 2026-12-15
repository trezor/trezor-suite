import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';

interface DeviceLabelProps {
    deviceKey: DeviceKey | undefined;
    isDeviceLocked: boolean;
}

export const Brightness = ({ deviceKey, isDeviceLocked }: DeviceLabelProps) => {
    const { device } = useDevice(deviceKey);
    const { analytics } = useServices(injectDesktopAnalytics);
    const isSupportedDevice = device?.features?.capabilities?.includes('Capability_Brightness');

    if (!isSupportedDevice) {
        return null;
    }

    const handleClick = async () => {
        const result = await TrezorConnect.setBrightness({});
        if (result.success) {
            analytics.report({
                type: events.settingsDeviceChangeBrightnessEvent.name,
                payload: {},
            });
        }
    };

    return (
        <SectionItem
            title={<Translation id="TR_DEVICE_SETTINGS_BRIGHTNESS_TITLE" />}
            description={<Translation id="TR_DEVICE_SETTINGS_BRIGHTNESS_DESC" />}
            actions={
                <SectionItem.Button
                    onClick={handleClick}
                    isDisabled={isDeviceLocked}
                    intent="brand"
                    data-testid="@settings/device/brightness-switch"
                    tooltip={{
                        isActive: isDeviceLocked,
                        content: <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />,
                    }}
                >
                    <Translation id="TR_DEVICE_SETTINGS_BRIGHTNESS_BUTTON" />
                </SectionItem.Button>
            }
        />
    );
};
