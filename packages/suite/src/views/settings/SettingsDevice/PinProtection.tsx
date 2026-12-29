import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { Switch, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { changePinThunk } from '#src/actions/settings/deviceSettingsActions';
import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';

interface PinProtectionProps {
    isDeviceLocked: boolean;
}

export const PinProtection = ({ isDeviceLocked }: PinProtectionProps) => {
    const { device } = useDevice();
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const pinProtection = device?.features?.pin_protection ?? null;

    const handleChange = () => {
        dispatch(changePinThunk({ remove: !!pinProtection }));
        analytics.report({
            type: events.settingsDeviceChangePinProtectionEvent.name,
            payload: {
                remove: pinProtection,
            },
        });
    };

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.PinProtection}
            title={<Translation id="TR_DEVICE_SETTINGS_PIN_PROTECTION_TITLE" />}
            description={<Translation id="TR_DEVICE_SETTINGS_PIN_PROTECTION_DESC" />}
            actions={
                <Tooltip
                    isActive={isDeviceLocked}
                    content={<Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />}
                >
                    <Switch
                        isChecked={!!pinProtection}
                        onChange={handleChange}
                        isDisabled={isDeviceLocked}
                        data-testid="@settings/device/pin-switch"
                    />
                </Tooltip>
            }
        />
    );
};
