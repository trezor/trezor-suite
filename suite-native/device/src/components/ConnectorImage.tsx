import { useSelector } from 'react-redux';

import { type DeviceRootState, selectIsDeviceConnectedViaBluetooth } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Box, Image } from '@suite-native/atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const imageStyle = prepareNativeStyle<{ maxHeight?: number }>((_, { maxHeight }) => ({
    width: '100%',
    height: 170,
    maxHeight,
    contentFit: 'contain',
}));

export type ConnectorImageProps = {
    deviceKey: DeviceKey | undefined;
    maxHeight?: number;
};

export const ConnectorImage = ({ deviceKey, maxHeight }: ConnectorImageProps) => {
    const { applyStyle } = useNativeStyles();

    const isDeviceConnectedViaBluetooth = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnectedViaBluetooth(state, deviceKey),
    );

    if (!isDeviceConnectedViaBluetooth) {
        return (
            <Image
                source={require('../assets/connector.webp')}
                style={applyStyle(imageStyle, { maxHeight })}
            />
        );
    }

    return <Box style={applyStyle(imageStyle, { maxHeight })} />;
};
