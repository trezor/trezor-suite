import { type ReactNode } from 'react';

import { useDevice } from '@suite/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { isDeviceAcquired } from '@suite-common/suite-utils';
import { Banner, type BannerIntent } from '@trezor/components';
import { DEFAULT_FLAGSHIP_MODEL } from '@trezor/device';
import { mapTrezorModelToIcon } from '@trezor/product-components';

import { WebUsbButton } from '#src/components/suite/WebUsbButton';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectHasTransportOfType } from '#src/selectors/suite/suiteSelectors';

import { AcquireDeviceButton } from '../suite/AcquireDeviceButton';

type DeviceBannerProps = {
    deviceKey: DeviceKey | undefined;
    title: ReactNode;
    description?: ReactNode;
    intent?: BannerIntent;
    rightContent?: ReactNode;
};

export const DeviceBanner = ({
    deviceKey,
    title,
    description,
    intent = 'warning',
    rightContent,
}: DeviceBannerProps) => {
    const { device } = useDevice(deviceKey);
    const isWebUsbTransport = useSelector(selectHasTransportOfType('WebUsbTransport'));
    const deviceConnectedButNotAcquired = device && !isDeviceAcquired(device);
    const selectedDeviceModelInternal = device?.features?.internal_model || DEFAULT_FLAGSHIP_MODEL;

    return (
        <Banner
            data-testid="@settings/device/disconnected-device-banner"
            intent={intent}
            icon={mapTrezorModelToIcon[selectedDeviceModelInternal]}
            title={title}
            description={description}
            rightContent={
                rightContent ?? (
                    <>
                        {deviceConnectedButNotAcquired && (
                            <AcquireDeviceButton deviceKey={device?.key} />
                        )}
                        {isWebUsbTransport && !device?.connected && (
                            <WebUsbButton intent={intent} size="small" />
                        )}
                    </>
                )
            }
        />
    );
};
