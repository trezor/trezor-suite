import { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey, type TrezorDevice } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { AnimatedBox, Button } from '@suite-native/atoms';
import { useConnectDeviceHandler } from '@suite-native/device';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { useDeviceManager } from '../hooks/useDeviceManager';

type ConnectButtonProps = {
    deviceKey: DeviceKey | undefined;
    onSelectDevice: (device: TrezorDevice) => void;
};

const buttonWrapperStyle = prepareNativeStyle(utils => ({
    paddingTop: utils.spacings.sp32,
    paddingHorizontal: utils.spacings.sp16,
}));

export const ConnectButton = ({ deviceKey, onSelectDevice }: ConnectButtonProps) => {
    const { setIsDeviceManagerVisible } = useDeviceManager();
    const { applyStyle } = useNativeStyles();
    const { analytics } = useServices(injectNativeAnalytics);
    const hasDiscovery = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    const { onConnectDevicePress } = useConnectDeviceHandler(deviceKey);

    const handleConnectDevice = () => {
        if (device) {
            onSelectDevice(device);
        }
        setIsDeviceManagerVisible(false);

        onConnectDevicePress();

        analytics.report({
            type: events.switcherEvent.name,
            payload: { action: 'connectDeviceButton' },
        });
    };

    return (
        <AnimatedBox style={applyStyle(buttonWrapperStyle)} entering={FadeInUp} exiting={FadeOutUp}>
            <Button
                iconLeft="trezorDevices"
                intent="neutral"
                priority="secondary"
                isFloating
                isDisabled={hasDiscovery}
                onPress={handleConnectDevice}
            >
                <Translation id="deviceManager.connectButton" />
            </Button>
        </AnimatedBox>
    );
};
