import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { changePinThunk } from '#src/actions/settings/deviceSettingsActions';
import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';

interface ChangePinProps {
    isDeviceLocked: boolean;
}

export const ChangePin = ({ isDeviceLocked }: ChangePinProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const handleClick = () => {
        dispatch(changePinThunk({ remove: false }));
        analytics.report({
            type: events.settingsDeviceChangePinEvent.name,
        });
    };

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.ChangePin}
            title={<Translation id="TR_DEVICE_SETTINGS_CHANGE_PIN_TITLE" />}
            description={<Translation id="TR_DEVICE_SETTINGS_CHANGE_PIN_DESC" />}
            actions={
                <SectionItem.Button
                    onClick={handleClick}
                    isDisabled={isDeviceLocked}
                    intent="brand"
                    tooltip={{
                        isActive: isDeviceLocked,
                        content: <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />,
                    }}
                >
                    <Translation id="TR_CHANGE_PIN" />
                </SectionItem.Button>
            }
        />
    );
};
