import { useSelector } from 'react-redux';

import { selectIsDeviceAuthenticityCheckSupported } from '@suite-common/device-authenticity';
import { BannerInline, TouchableSwitchRow } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useOpenLink } from '@suite-native/link';
import { SettingsStackRoutes } from '@suite-native/navigation';
import {
    selectIsDeviceAuthenticityCheckEnabled,
    setDeviceAuthenticityCheckEnabled,
} from '@suite-native/settings';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { HELP_CENTER_DEVICE_AUTHENTICATION_MOBILE } from '@trezor/urls';

import { useSettingsNavigateTo } from '../navigation/useSettingsNavigateTo';

export const ToggleDeviceAuthenticityCheckCard = () => {
    const isDeviceAuthenticityCheckSupported = useSelector(
        selectIsDeviceAuthenticityCheckSupported,
    );
    const isDeviceAuthenticityCheckEnabled = useSelector(selectIsDeviceAuthenticityCheckEnabled);

    const { dispatch } = useServices(injectDispatch);
    const navigateTo = useSettingsNavigateTo();
    const openLink = useOpenLink();

    const handleToggle = (value: boolean) => {
        if (value) {
            dispatch(setDeviceAuthenticityCheckEnabled(true));
        } else {
            navigateTo(SettingsStackRoutes.TurnOffDeviceAuthenticityCheck);
        }
    };

    const handleLearnMorePress = () => {
        openLink(HELP_CENTER_DEVICE_AUTHENTICATION_MOBILE);
    };

    return (
        <TouchableSwitchRow
            icon="trezorDevices"
            text={<Translation id="moduleSettings.advanced.authenticityChecks.device.title" />}
            accessibilityLabel="device authenticity check"
            description={
                <Translation id="moduleSettings.advanced.authenticityChecks.device.subtitle" />
            }
            onLearnMorePress={handleLearnMorePress}
            isChecked={isDeviceAuthenticityCheckEnabled}
            onChange={handleToggle}
        >
            {!isDeviceAuthenticityCheckSupported && (
                <BannerInline
                    intent="neutral"
                    title={<Translation id="moduleSettings.notSupported" />}
                />
            )}
        </TouchableSwitchRow>
    );
};
