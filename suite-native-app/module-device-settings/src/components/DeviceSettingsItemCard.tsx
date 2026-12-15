import { useSelector } from 'react-redux';

import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import {
    CompactCardWithIconLayout,
    type CompactCardWithIconLayoutProps,
} from '@suite-native/atoms';

type DeviceSettingsItemCardProps = CompactCardWithIconLayoutProps & {
    deviceKey: DeviceKey | undefined;
};

export const DeviceSettingsItemCard = ({
    deviceKey,
    icon,
    title,
    onPress,
    variant,
    alertBoxProps,
    testID,
    subtitle,
}: DeviceSettingsItemCardProps) => {
    const hasRunningDiscovery = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );

    return (
        <CompactCardWithIconLayout
            alertBoxProps={alertBoxProps}
            icon={icon}
            onPress={onPress}
            title={title}
            variant={variant}
            subtitle={subtitle}
            isDisabled={hasRunningDiscovery}
            testID={testID}
        />
    );
};
