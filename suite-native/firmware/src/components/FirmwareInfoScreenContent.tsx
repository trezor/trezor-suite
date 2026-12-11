import React from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectHasDeviceFirmwareInstalled,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { IconList, IconListTextItem, Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

export const FirmwareInfoScreenContent = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const hasDeviceFirmwareInstalled = useSelector((state: DeviceRootState) =>
        selectHasDeviceFirmwareInstalled(state, selectedDeviceKey),
    );

    const item1TranslationId = hasDeviceFirmwareInstalled
        ? 'firmware.firmwareInfoScreen.list.item1.update'
        : 'firmware.firmwareInfoScreen.list.item1.install';

    const item3TranslationId = hasDeviceFirmwareInstalled
        ? 'firmware.firmwareInfoScreen.list.item3.update'
        : 'firmware.firmwareInfoScreen.list.item3.install';

    return (
        <IconList textVariant="body-md">
            <IconListTextItem icon="clock">
                <Translation id={item1TranslationId} />
            </IconListTextItem>
            <IconListTextItem icon="prohibit">
                <Translation
                    id="firmware.firmwareInfoScreen.list.item2"
                    values={{ b: chunks => <Text variant="body-md-strong">{chunks}</Text> }}
                />
            </IconListTextItem>
            <IconListTextItem icon="check">
                <Translation
                    id={item3TranslationId}
                    values={{ b: chunks => <Text variant="body-md-strong">{chunks}</Text> }}
                />
            </IconListTextItem>
        </IconList>
    );
};
