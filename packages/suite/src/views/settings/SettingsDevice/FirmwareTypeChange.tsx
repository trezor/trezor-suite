import { useDevice } from '@suite/device';
import { getSuiteFirmwareTypeString } from '@suite/firmware-upgrade';
import { Translation } from '@suite/intl';
import { Anchor, SettingsAnchor, gotoThunk } from '@suite/router';
import { firmwareActions } from '@suite-common/firmware';
import { type DeviceKey } from '@suite-common/suite-types';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import {
    getFirmwareVersion,
    hasBitcoinOnlyFirmware,
    isBitcoinOnlyDevice,
} from '@trezor/device-utils';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { HELP_FIRMWARE_TYPE } from '@trezor/urls';

interface FirmwareTypeProps {
    deviceKey: DeviceKey | undefined;
    isDeviceLocked: boolean;
}

export const FirmwareTypeChange = ({ deviceKey, isDeviceLocked }: FirmwareTypeProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { device } = useDevice(deviceKey);

    if (!device?.features) {
        return null;
    }

    const bitcoinOnlyDevice = isBitcoinOnlyDevice(device);
    const currentFwVersion = getFirmwareVersion(device);
    const currentFwType = getSuiteFirmwareTypeString(device.firmwareType);
    const actionButtonId = hasBitcoinOnlyFirmware(device)
        ? 'TR_SWITCH_TO_REGULAR'
        : 'TR_SWITCH_TO_BITCOIN_ONLY';

    const handleAction = () => {
        dispatch(gotoThunk({ routeName: 'firmware-type', params: { cancelable: true } }));
        dispatch(firmwareActions.setSwitchFirmwareType(true));
    };

    return (
        <Anchor anchorId={SettingsAnchor.FirmwareType}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_FIRMWARE_TYPE" />}
                    description={
                        currentFwVersion && currentFwType ? (
                            <Translation
                                id="TR_YOUR_FIRMWARE_TYPE"
                                values={{
                                    version: (
                                        <Button
                                            intent="neutral"
                                            priority="secondary"
                                            size="small"
                                            href={HELP_FIRMWARE_TYPE}
                                            margin={{ left: 4 }}
                                        >
                                            <Translation id={currentFwType} />
                                        </Button>
                                    ),
                                }}
                            />
                        ) : (
                            <Translation id="TR_YOUR_CURRENT_FIRMWARE_UNKNOWN" />
                        )
                    }
                    actions={
                        !bitcoinOnlyDevice ? (
                            <SectionItem.Button
                                intent="brand"
                                onClick={handleAction}
                                data-testid="@settings/device/switch-fw-type-button"
                                isDisabled={isDeviceLocked}
                                tooltip={{
                                    isActive: isDeviceLocked,
                                    content: (
                                        <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                                    ),
                                }}
                            >
                                <Translation
                                    id={actionButtonId}
                                    values={{
                                        bitcoinOnly: (
                                            <Translation id="TR_FIRMWARE_TYPE_BITCOIN_ONLY" />
                                        ),
                                        regular: <Translation id="TR_FIRMWARE_TYPE_REGULAR" />,
                                    }}
                                />
                            </SectionItem.Button>
                        ) : undefined
                    }
                />
            )}
        </Anchor>
    );
};
