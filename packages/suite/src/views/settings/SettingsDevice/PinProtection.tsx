import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { Anchor, SettingsAnchor } from '@suite/router';
import { type DeviceKey } from '@suite-common/suite-types';
import { Switch, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { changePinThunk } from '#src/actions/settings/deviceSettingsActions';

interface PinProtectionProps {
    deviceKey: DeviceKey | undefined;
    isDeviceLocked: boolean;
}

export const PinProtection = ({ deviceKey, isDeviceLocked }: PinProtectionProps) => {
    const { device } = useDevice(deviceKey);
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
        <Anchor anchorId={SettingsAnchor.PinProtection}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_DEVICE_SETTINGS_PIN_PROTECTION_TITLE" />}
                    description={<Translation id="TR_DEVICE_SETTINGS_PIN_PROTECTION_DESC" />}
                    actions={
                        <Tooltip
                            isActive={isDeviceLocked}
                            content={
                                <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                            }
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
            )}
        </Anchor>
    );
};
