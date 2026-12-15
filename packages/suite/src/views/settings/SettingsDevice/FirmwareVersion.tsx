import { useDevice } from '@suite/device';
import { Translation, useTranslation } from '@suite/intl';
import { Anchor, SettingsAnchor, gotoThunk } from '@suite/router';
import { type AcquiredDevice, type DeviceKey } from '@suite-common/suite-types';
import { getChangelogUrl } from '@suite-common/suite-utils';
import { Button, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { getFirmwareVersion } from '@trezor/device-utils';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { preloadForegroundApp } from '#src/components/suite/modals/ModalSwitcher/lazyForegroundApps';

type GetButtonLabelIdParams = { device: AcquiredDevice };

const getButtonLabelId = ({ device }: GetButtonLabelIdParams) => {
    if (!device.firmwareReleaseConfigInfo?.isNewer) {
        return 'TR_REINSTALL';
    }
    switch (device.firmware) {
        case 'valid':
            return 'TR_REINSTALL';
        case 'required':
        case 'outdated':
            return 'TR_UPDATE_AVAILABLE';
        default:
            // FW unknown or none
            return 'TR_INSTALL_LATEST_FW';
    }
};

interface FirmwareVersionProps {
    deviceKey: DeviceKey | undefined;
    isDeviceLocked: boolean;
}

export const FirmwareVersion = ({ deviceKey, isDeviceLocked }: FirmwareVersionProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { device } = useDevice(deviceKey);
    const { translationString } = useTranslation();

    if (!device?.features) {
        return null;
    }

    const currentFwVersion = getFirmwareVersion(device);
    const { revision } = device.features;
    const changelogUrl = getChangelogUrl(device, revision);

    const handleUpdate = () => {
        dispatch(gotoThunk({ routeName: 'firmware-index', params: { cancelable: true } }));
    };
    const handlePreload = () => preloadForegroundApp('firmware');

    return (
        <Anchor anchorId={SettingsAnchor.FirmwareVersion}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_FIRMWARE_VERSION" />}
                    description={
                        currentFwVersion ? (
                            <Translation
                                id="TR_YOUR_FIRMWARE_VERSION"
                                values={{
                                    version: (
                                        <Tooltip content={revision} display="inline-flex">
                                            <Button
                                                intent="neutral"
                                                priority="secondary"
                                                size="small"
                                                isDisabled={!revision}
                                                href={revision ? changelogUrl : undefined}
                                                margin={{ left: 4 }}
                                            >
                                                {device.firmware === 'valid'
                                                    ? `${currentFwVersion} (${translationString('TR_UP_TO_DATE').toLowerCase()})`
                                                    : currentFwVersion}
                                            </Button>
                                        </Tooltip>
                                    ),
                                }}
                            />
                        ) : (
                            <Translation id="TR_YOUR_CURRENT_FIRMWARE_UNKNOWN" />
                        )
                    }
                    actions={
                        <SectionItem.Button
                            intent="brand"
                            onClick={handleUpdate}
                            onMouseEnter={handlePreload}
                            onFocus={handlePreload}
                            data-testid="@settings/device/update-button"
                            isDisabled={isDeviceLocked}
                            tooltip={{
                                isActive: isDeviceLocked,
                                content: (
                                    <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                                ),
                            }}
                        >
                            <Translation id={getButtonLabelId({ device })} />
                        </SectionItem.Button>
                    }
                />
            )}
        </Anchor>
    );
};
