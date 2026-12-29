import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { removeThpCredentialsThunk, startThpAutoconnectThunk } from '@suite-common/thp';
import { Switch } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';

interface PinProtectionProps {
    isDeviceLocked: boolean;
}

export const ThpAutoconnect = ({ isDeviceLocked }: PinProtectionProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const { device } = useDevice();

    if (device?.thp?.credentials === undefined) {
        return null;
    }

    const autoconnectCredentials = device.thp.credentials.filter(
        credential => credential?.autoconnect,
    );

    const isAutoconnectOn = autoconnectCredentials.length > 0;

    const handleChange = async () => {
        if (isAutoconnectOn) {
            await dispatch(
                removeThpCredentialsThunk({ device, credentials: autoconnectCredentials }),
            ).unwrap();
        } else {
            dispatch(startThpAutoconnectThunk({ device }));
        }

        analytics.report({
            type: events.settingsDeviceChangeThpAutoconnectEvent.name,
            payload: {
                action: isAutoconnectOn ? 'disable-autoconnect' : 'enable-autoconnect',
            },
        });
    };

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.ThpAutoconnect}
            title={<Translation id="TR_THP_SETTINGS_AUTO_CONNECT" />}
            description={<Translation id="TR_THP_SETTINGS_AUTO_CONNECT_DESCRIPTION" />}
            actions={
                <Switch
                    isChecked={isAutoconnectOn}
                    onChange={handleChange}
                    isDisabled={isDeviceLocked}
                    data-testid="@settings/device/thp-autoconnect"
                />
            }
        />
    );
};
