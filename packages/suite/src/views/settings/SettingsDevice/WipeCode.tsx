import { events, injectDesktopAnalytics } from '@suite/analytics';
import { LearnMoreButton } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { Anchor, SettingsAnchor } from '@suite/router';
import { selectIsDeviceProtectedByWipeCode } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { HELP_CENTER_WIPE_CODE_URL } from '@trezor/urls';

import { changeWipeCodeThunk } from '#src/actions/settings/deviceSettingsActions';
import { useSelector } from '#src/hooks/suite/useSelector';

interface Props {
    deviceKey: DeviceKey | undefined;
    isDeviceLocked: boolean;
}

export const WipeCode = ({ deviceKey, isDeviceLocked }: Props) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const isDeviceProtectedByWipeCode = useSelector(state =>
        selectIsDeviceProtectedByWipeCode(state, deviceKey),
    );

    const enableWipeCode = () => {
        dispatch(changeWipeCodeThunk({ remove: false, deviceKey }));
        analytics.report({
            type: isDeviceProtectedByWipeCode
                ? events.settingsDeviceChangeWipeCodeEvent.name
                : events.settingsDeviceSetupWipeCodeEvent.name,
        });
    };

    const disableWipeCode = () => {
        dispatch(changeWipeCodeThunk({ remove: true, deviceKey }));
        analytics.report({
            type: events.settingsDeviceDisableWipeCodeEvent.name,
        });
    };

    return (
        <Anchor anchorId={SettingsAnchor.WipeCode}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_DEVICE_SETTINGS_WIPE_CODE_TITLE" />}
                    description={<Translation id="TR_DEVICE_SETTINGS_WIPE_CODE_DESC" />}
                    bottomContent={<LearnMoreButton url={HELP_CENTER_WIPE_CODE_URL} />}
                    actions={
                        <>
                            <SectionItem.Button
                                onClick={enableWipeCode}
                                isDisabled={isDeviceLocked}
                                intent="critical"
                                tooltip={{
                                    isActive: isDeviceLocked,
                                    content: (
                                        <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                                    ),
                                }}
                            >
                                <Translation
                                    id={
                                        isDeviceProtectedByWipeCode
                                            ? 'TR_CHANGE_WIPE_CODE'
                                            : 'TR_SETUP_WIPE_CODE'
                                    }
                                />
                            </SectionItem.Button>
                            {isDeviceProtectedByWipeCode && (
                                <SectionItem.Button
                                    onClick={disableWipeCode}
                                    isDisabled={isDeviceLocked}
                                    intent="critical"
                                    tooltip={{
                                        isActive: isDeviceLocked,
                                        content: (
                                            <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                                        ),
                                    }}
                                >
                                    <Translation id="TR_REMOVE_WIPE_CODE" />
                                </SectionItem.Button>
                            )}
                        </>
                    }
                />
            )}
        </Anchor>
    );
};
