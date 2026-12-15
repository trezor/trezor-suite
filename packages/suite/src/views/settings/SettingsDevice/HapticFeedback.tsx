import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { Anchor, SettingsAnchor } from '@suite/router';
import { type DeviceKey } from '@suite-common/suite-types';
import { Switch, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { applySettingsThunk } from '#src/actions/settings/deviceSettingsActions';

interface DeviceLabelProps {
    deviceKey: DeviceKey | undefined;
    isDeviceLocked: boolean;
}

export const HapticFeedback = ({ deviceKey, isDeviceLocked }: DeviceLabelProps) => {
    const { device } = useDevice(deviceKey);
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const isSupportedDevice = device?.features?.capabilities?.includes('Capability_Haptic');

    if (!isSupportedDevice) {
        return null;
    }

    const hapticEnabled = device?.features?.haptic_feedback ?? false;

    const handleChange = async () => {
        const result = await dispatch(
            applySettingsThunk({ haptic_feedback: !hapticEnabled, deviceKey }),
        );

        if (result?.success) {
            analytics.report({
                type: events.settingsDeviceChangeHapticFeedbackEvent.name,
                payload: { value: !hapticEnabled },
            });
        }
    };

    return (
        <Anchor anchorId={SettingsAnchor.PinProtection}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_DEVICE_SETTINGS_HAPTIC_FEEDBACK_TITLE" />}
                    description={<Translation id="TR_DEVICE_SETTINGS_HAPTIC_FEEDBACK_DESC" />}
                    actions={
                        <Tooltip
                            isActive={isDeviceLocked}
                            content={
                                <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                            }
                        >
                            <Switch
                                isChecked={hapticEnabled}
                                onChange={handleChange}
                                isDisabled={isDeviceLocked}
                                data-testid="@settings/device/haptic-switch"
                            />
                        </Tooltip>
                    }
                />
            )}
        </Anchor>
    );
};
