import { useSelector } from 'react-redux';

import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey, type TrezorDevice } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { HStack, Loader, Text } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { WalletLabel } from '@suite-native/wallet';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { WalletRememberModeIconButton } from './WalletRememberModeIconButton';

type WalletRowProps = {
    device: TrezorDevice;
    selectedDeviceKey: DeviceKey | undefined;
};

const walletRowStyle = prepareNativeStyle(utils => ({
    paddingHorizontal: utils.spacings.sp16,
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 60,
}));

export const WalletRow = ({ device, selectedDeviceKey }: WalletRowProps) => {
    const { applyStyle } = useNativeStyles();
    const hasDiscovery = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, selectedDeviceKey),
    );

    const walletNameLabel = device.useEmptyPassphrase ? (
        <Translation id="moduleSettings.viewOnly.wallet.standard" />
    ) : (
        <Translation
            id="moduleSettings.viewOnly.wallet.defaultPassphrase"
            values={{ index: device.walletNumber }}
        />
    );

    const showToggleButton = device.remember || !hasDiscovery;

    return (
        <HStack key={device.instance} style={applyStyle(walletRowStyle)}>
            <HStack spacing="sp12" alignItems="center">
                <Icon name={device.useEmptyPassphrase ? 'wallet' : 'password'} size="mediumLarge" />
                <Text variant="body-sm-strong">
                    <WalletLabel
                        deviceStaticSessionId={device.state?.staticSessionId}
                        deviceKey={selectedDeviceKey}
                        fallbackLabel={walletNameLabel}
                    />
                </Text>
            </HStack>
            {showToggleButton ? (
                <WalletRememberModeIconButton device={device} />
            ) : (
                <Loader size="small" />
            )}
        </HStack>
    );
};
