import { type MouseEventHandler } from 'react';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { acquireDeviceThunk } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { TroubleshootingTips } from '#src/components/suite/troubleshooting/TroubleshootingTips';

type DeviceTrezorHostProtocolPairProps = {
    deviceKey: DeviceKey | undefined;
};

export const DeviceTrezorHostProtocolPair = ({ deviceKey }: DeviceTrezorHostProtocolPairProps) => {
    const { isLocked, device } = useDevice(deviceKey);
    const { dispatch } = useServices(injectDispatch);

    const isDeviceLocked = isLocked();

    const handleStartPairing: MouseEventHandler = () => {
        dispatch(acquireDeviceThunk({ requestedDevice: device }));
    };

    const ctaButton = (
        <Banner.Button
            data-testid="@device-acquire"
            isLoading={isDeviceLocked}
            onClick={handleStartPairing}
        >
            <Translation id="TR_CONTINUE" />
        </Banner.Button>
    );

    return (
        <TroubleshootingTips
            label={<Translation id="TR_THP_CREATE_SECURE_CONNECTION" />}
            cta={ctaButton}
            intent="info"
            items={[]}
        />
    );
};
