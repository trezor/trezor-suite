import { useSelector } from 'react-redux';

import { type DeviceRootState, selectSelectedDeviceKey } from '@suite-common/device';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import {
    CompactCardWithIconLayout,
    type CompactCardWithIconLayoutProps,
} from '@suite-native/atoms';

export const DeviceSettingsItemCard = ({
    icon,
    title,
    onPress,
    variant,
    alertBoxProps,
    testID,
    subtitle,
}: CompactCardWithIconLayoutProps) => {
    const hasRunningDiscovery = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, selectSelectedDeviceKey(state)),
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
