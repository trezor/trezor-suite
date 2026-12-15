import {
    type BannerInlineProps,
    Box,
    Button,
    Card,
    Text,
    resetLetterSpacingOnAndroidStyle,
} from '@suite-native/atoms';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import { models } from '@trezor/device-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { type BluetoothDevice } from '../types';
import { DeviceColorImage } from './DeviceColorImage';

type Variant = 'connect' | 'remove';

type BluetoothDeviceCardProps = {
    variant: 'connect' | 'remove';
    device: BluetoothDevice;
    onButtonPress: (device: BluetoothDevice) => void;
};

const variantToButtonTranslationMap = {
    connect: 'bluetooth.deviceCard.connect.actionButton',
    remove: 'bluetooth.deviceCard.remove.actionButton',
} as const satisfies Record<Variant, TxKeyPath>;

const cardStyle = prepareNativeStyle(utils => ({
    paddingTop: utils.spacings.sp32,
    gap: utils.spacings.sp24,
}));

const buttonStyle = prepareNativeStyle(_ => ({
    alignSelf: 'stretch',
}));

export const BluetoothDeviceCard = ({
    variant,
    device,
    onButtonPress,
}: BluetoothDeviceCardProps) => {
    const { applyStyle } = useNativeStyles();

    const buttonTranslation = variantToButtonTranslationMap[variant];
    const { deviceModel, deviceColor } = device.manufacturerData;
    const modelConfig = models[deviceModel];

    const isConnecting =
        variant === 'connect' &&
        device.connectionStatus.type !== 'disconnected' &&
        device.connectionStatus.type !== 'connection-error';
    const isPairingInProgress = variant === 'connect' && device.connectionStatus.type === 'pairing';
    const pairingHintInlineAlert: BannerInlineProps = {
        title: <Translation id="bluetooth.deviceCard.connect.pairingHint" />,
        intent: 'info',
    };

    return (
        <Card
            style={applyStyle(cardStyle)}
            alertProps={isPairingInProgress ? pairingHintInlineAlert : undefined}
            alertPosition="bottom"
        >
            <Box alignItems="center">
                <DeviceColorImage color={deviceColor} />
            </Box>
            <Box alignItems="center">
                <Text variant="headline-sm">{device.name}</Text>
                <Text
                    variant="body-sm"
                    color="contentSecondary"
                    style={applyStyle(resetLetterSpacingOnAndroidStyle)}
                >
                    {modelConfig.name}
                    {' • '}
                    {modelConfig.colors[deviceColor] ?? (
                        <Translation id="bluetooth.deviceCard.unknownColor" />
                    )}
                </Text>
            </Box>
            <Button
                isLoading={isConnecting}
                // A stale device may be gone, it becomes connectable once it advertises again.
                isDisabled={isConnecting || (variant === 'connect' && device.isStale === true)}
                onPress={() => onButtonPress(device)}
                style={applyStyle(buttonStyle)}
            >
                <Translation id={buttonTranslation} />
            </Button>
        </Card>
    );
};
