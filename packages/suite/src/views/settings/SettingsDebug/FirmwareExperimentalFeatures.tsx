import { useDevice } from '@suite/device';
import { Switch, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { DeviceModelInternal } from '@trezor/device-utils';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { applySettingsThunk } from '#src/actions/settings/deviceSettingsActions';

export const FirmwareExperimentalFeatures = () => {
    const { device, isLocked } = useDevice();
    const { dispatch } = useServices(injectDispatch);

    // Legacy firmware does not implement the setting and fails with "No setting provided".
    if (device?.features?.internal_model === DeviceModelInternal.T1B1) {
        return null;
    }

    // Firmware reports the setting only while unlocked and outside bootloader, and core firmware
    // older than 2.3.5 never reports it. Toggling an unknown value would always send `true`.
    const experimentalFeatures = device?.features?.experimental_features;
    const isSettingKnown = typeof experimentalFeatures === 'boolean';
    const isEnabled = experimentalFeatures === true;

    const handleChange = () => dispatch(applySettingsThunk({ experimental_features: !isEnabled }));

    return (
        <SectionItem
            data-testid="@settings/debug/firmware-experimental-features"
            title="Firmware experimental features"
            description="Enable experimental message types on the device, same as trezorctl set experimental-features on. The device asks for confirmation when enabling."
            actions={
                <Tooltip
                    isActive={!isSettingKnown}
                    content="Connect and unlock a device with firmware 2.3.5 or newer to read the current setting."
                >
                    <Switch
                        isChecked={isEnabled}
                        onChange={handleChange}
                        isDisabled={!isSettingKnown || isLocked()}
                        data-testid="@settings/debug/firmware-experimental-features/switch"
                    />
                </Tooltip>
            }
        />
    );
};
