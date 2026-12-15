import { useDevice } from '@suite/device';
import { LearnMoreButton } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { Anchor, SettingsAnchor, gotoThunk } from '@suite/router';
import { type DeviceKey } from '@suite-common/suite-types';
import { getFirmwareDowngradeUrl } from '@suite-common/suite-utils';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

type CustomFirmwareProps = {
    deviceKey: DeviceKey | undefined;
};

export const CustomFirmware = ({ deviceKey }: CustomFirmwareProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { device, isLocked } = useDevice(deviceKey);

    const isDeviceLocked = isLocked();
    const firmwareDowngradeUrl = getFirmwareDowngradeUrl(device);

    const openModal = () =>
        dispatch(gotoThunk({ routeName: 'firmware-custom', params: { cancelable: true } }));

    return (
        <Anchor anchorId={SettingsAnchor.CustomFirmware}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_DEVICE_SETTINGS_CUSTOM_FIRMWARE_TITLE" />}
                    description={
                        <Translation id="TR_DEVICE_SETTINGS_CUSTOM_FIRMWARE_DESCRIPTION" />
                    }
                    bottomContent={
                        firmwareDowngradeUrl ? (
                            <LearnMoreButton url={firmwareDowngradeUrl} />
                        ) : undefined
                    }
                    actions={
                        <SectionItem.Button
                            onClick={openModal}
                            intent="critical"
                            isDisabled={isDeviceLocked}
                            data-testid="@settings/device/custom-firmware-modal-button"
                            tooltip={{
                                isActive: isDeviceLocked,
                                content: (
                                    <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                                ),
                            }}
                        >
                            <Translation id="TR_DEVICE_SETTINGS_CUSTOM_FIRMWARE_BUTTON" />
                        </SectionItem.Button>
                    }
                />
            )}
        </Anchor>
    );
};
