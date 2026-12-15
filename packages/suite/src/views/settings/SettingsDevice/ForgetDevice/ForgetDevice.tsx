import { useState } from 'react';

import { Translation } from '@suite/intl';
import { selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import * as deviceUtils from '@suite-common/suite-utils';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { SectionItem } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { ForgetDeviceModal } from './ForgetDeviceModal';

type ForgetDeviceProps = {
    deviceKey: DeviceKey | undefined;
};

export const ForgetDevice = ({ deviceKey }: ForgetDeviceProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const selectedDevice = useSelector(state => selectDeviceByKey(state, deviceKey));
    const hasRunningDiscovery = useSelector(state => selectHasRunningDiscovery(state, deviceKey));

    if (!selectedDevice || !deviceUtils.isDeviceAcquired(selectedDevice)) {
        return null;
    }

    const handleClick = () => setIsModalOpen(true);
    const handleModalCancel = () => setIsModalOpen(false);

    return (
        <>
            {isModalOpen && <ForgetDeviceModal onCancel={handleModalCancel} />}
            <SectionItem
                data-testid="@settings/device/forget"
                title={<Translation id="TR_FORGET_DEVICE_HEADING" />}
                description={<Translation id="TR_FORGET_DEVICE_DESCRIPTION" />}
                actions={
                    <SectionItem.Button
                        onClick={handleClick}
                        intent="warning"
                        isDisabled={hasRunningDiscovery}
                        data-testid="@settings/device/forget-button"
                    >
                        <Translation id="TR_FORGET" />
                    </SectionItem.Button>
                }
            />
        </>
    );
};
