import { type MouseEventHandler } from 'react';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import { isDesktop } from '@trezor/env-utils';
import { TrezorBodyIcon } from '@trezor/icons';

import { TroubleshootingTips } from '#src/components/suite/troubleshooting/TroubleshootingTips';
import {
    TROUBLESHOOTING_TIP_CLOSE_ALL_TABS,
    TROUBLESHOOTING_TIP_RECONNECT,
} from '#src/components/suite/troubleshooting/tips/troubleshootingTipItems';

import { AcquireDeviceButton } from '../AcquireDeviceButton';
import { type TroubleshootingTipsItem } from '../troubleshooting/TroubleshootingTipsItem';

type DeviceUsedElsewhereProps = {
    deviceKey: DeviceKey | undefined;
};

export const DeviceUsedElsewhere = ({ deviceKey }: DeviceUsedElsewhereProps) => {
    const { device } = useDevice(deviceKey);

    const handleClick: MouseEventHandler = e => {
        e.stopPropagation();
    };

    const tips: TroubleshootingTipsItem[] = [
        {
            key: 'device-used-elsewhere',
            heading: <Translation id="TR_DEVICE_CONNECTED_UNACQUIRED" />,
            description: (
                <Translation
                    id="TR_DEVICE_CONNECTED_UNACQUIRED_DESCRIPTION"
                    values={{
                        transportSessionOwner: device?.transportSessionOwner || 'unknown',
                    }}
                />
            ),
            icon: TrezorBodyIcon,
        },
        TROUBLESHOOTING_TIP_CLOSE_ALL_TABS,
        TROUBLESHOOTING_TIP_RECONNECT,
    ];

    return (
        <TroubleshootingTips
            label={<Translation id="TR_ACQUIRE_DEVICE_TITLE" />}
            cta={<AcquireDeviceButton deviceKey={deviceKey} onClick={handleClick} />}
            items={tips}
            intent="info"
            toggleText={
                isDesktop() ? <Translation id="TR_TROUBLE_SHOOTING_BLUETOOTH" /> : undefined
            }
        />
    );
};
