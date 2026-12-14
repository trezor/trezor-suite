import React from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState, selectHasDeviceFirmwareInstalled } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { IconList, IconListTextItem, Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

type FirmwareInfoScreenContentProps = {
    deviceKey: DeviceKey | undefined;
};

export const FirmwareInfoScreenContent = ({ deviceKey }: FirmwareInfoScreenContentProps) => {
    const hasDeviceFirmwareInstalled = useSelector((state: DeviceRootState) =>
        selectHasDeviceFirmwareInstalled(state, deviceKey),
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
