import { useMemo } from 'react';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { Anchor, SettingsAnchor } from '@suite/router';
import { selectSupportedDeviceLanguages } from '@suite-common/device';
import { type Locale } from '@suite-common/locale';
import { type DeviceKey } from '@suite-common/suite-types';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { changeLanguageThunk } from '#src/actions/settings/deviceSettingsActions';
import { useSelector } from '#src/hooks/suite/useSelector';

interface ChangeLanguageProps {
    deviceKey: DeviceKey | undefined;
    isDeviceLocked: boolean;
}

export const ChangeLanguage = ({ deviceKey, isDeviceLocked }: ChangeLanguageProps) => {
    const { device } = useDevice(deviceKey);
    const { dispatch } = useServices(injectDispatch);

    const supportedDeviceLanguages = useSelector(state =>
        selectSupportedDeviceLanguages(state, device?.key),
    );

    type OnChangeParams = { value: Locale };

    const onChange = ({ value }: OnChangeParams) => {
        dispatch(changeLanguageThunk({ device, language: value, deviceKey }));
    };

    const languageOptions = useMemo(
        () =>
            supportedDeviceLanguages.map(({ value, label, isBeta }) => ({
                value,
                label: label + (isBeta ? ' (beta)' : ''),
            })),
        [supportedDeviceLanguages],
    );

    if (supportedDeviceLanguages.length <= 1) {
        return null;
    }

    const selectedValue = languageOptions.find(
        option => option.value === device?.features?.language,
    );

    return (
        <Anchor anchorId={SettingsAnchor.FirmwareLanguage}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_LANGUAGE" />}
                    actions={
                        <SectionItem.Select
                            value={selectedValue}
                            options={languageOptions}
                            onChange={onChange}
                            isDisabled={isDeviceLocked}
                            tooltip={{
                                isActive: isDeviceLocked,
                                content: (
                                    <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                                ),
                            }}
                            data-testid="@settings/device/firmware-language-select"
                        />
                    }
                />
            )}
        </Anchor>
    );
};
