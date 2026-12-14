import { type JSX } from 'react';

import { Translation } from '@suite/intl';
import { selectDeviceInternalModel } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Banner } from '@trezor/components';
import { DEFAULT_FLAGSHIP_MODEL } from '@trezor/device';
import { mapTrezorModelToIcon } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';

type ConnectDevicePromoProps = {
    deviceKey: DeviceKey | undefined;
    title: JSX.Element | string;
    description: JSX.Element | string;
};

const ConnectDevicePromo = ({ deviceKey, title, description }: ConnectDevicePromoProps) => {
    const deviceModelInternal = useSelector(state => selectDeviceInternalModel(state, deviceKey));

    return (
        <Banner
            intent="warning"
            data-testid="@warning/trezorNotConnected"
            icon={mapTrezorModelToIcon[deviceModelInternal || DEFAULT_FLAGSHIP_MODEL]}
            title={title}
            description={description}
        />
    );
};

type ConnectDeviceGenericPromoProps = {
    deviceKey: DeviceKey | undefined;
};

export const ConnectDeviceGenericPromo = ({ deviceKey }: ConnectDeviceGenericPromoProps) => (
    <ConnectDevicePromo
        deviceKey={deviceKey}
        title={<Translation id="TR_CONNECT_DEVICE_GENERIC_PROMO_TITLE" />}
        description={<Translation id="TR_CONNECT_DEVICE_GENERIC_PROMO_DESCRIPTION" />}
    />
);
