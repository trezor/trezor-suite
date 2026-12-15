import { useSelector } from 'react-redux';

import { A } from '@mobily/ts-belt';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectDeviceInstances,
    selectIsPortfolioTrackerDevice,
} from '@suite-common/device';
import { type DeviceKey, type TrezorDevice } from '@suite-common/suite-types';
import { startDiscoveryThunk } from '@suite-common/wallet-core';
import { VStack } from '@suite-native/atoms';
import {
    type NativeDeviceRootState,
    selectHasNoDeviceWithEmptyPassphrase,
} from '@suite-native/device';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { WalletItem } from './WalletItem';
import { WalletItemBase } from './WalletItemBase';
import { useDeviceManager } from '../hooks/useDeviceManager';

type WalletListProps = {
    deviceKey: DeviceKey | undefined;
    onSelectDevice: (device: TrezorDevice) => void;
};

export const WalletList = ({ deviceKey, onSelectDevice }: WalletListProps) => {
    const { dispatch } = useServices(injectDispatch);
    const selectedDevice = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, deviceKey),
    );
    const devices = useSelector((state: DeviceRootState) =>
        selectDeviceInstances(state, selectedDevice?.key),
    );
    const hasNoDeviceWithEmptyPassphrase = useSelector((state: NativeDeviceRootState) =>
        selectHasNoDeviceWithEmptyPassphrase(state, deviceKey),
    );
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, selectedDevice?.key),
    );
    const isSelectable = devices.length > 1 || hasNoDeviceWithEmptyPassphrase;
    const { setIsDeviceManagerVisible } = useDeviceManager();

    // we want to show placeholder in case there are only passphrase wallets without standard and not portfolio
    const showPlaceholder =
        hasNoDeviceWithEmptyPassphrase &&
        A.isNotEmpty(devices) &&
        !isPortfolioTrackerDevice &&
        selectedDevice?.connected;

    // on tap of placeholder we actually create device with empty passphrase and select it
    const handlePlaceholderPress = () => {
        if (selectedDevice === undefined) return;
        setIsDeviceManagerVisible(false);
        dispatch(
            startDiscoveryThunk({
                device: selectedDevice,
                trigger: 'add-wallet',
                isAddingHiddenWallet: false,
                isAddingExistingWallet: false,
            }),
        );
    };

    return (
        <VStack spacing="sp12" paddingHorizontal="sp16">
            {showPlaceholder && (
                <WalletItemBase
                    variant="standard"
                    onPress={handlePlaceholderPress}
                    isSelectable
                    isSelected={false}
                    selectedDeviceKey={deviceKey}
                />
            )}
            {devices.map(device => {
                if (!device.state) {
                    return null;
                }

                return (
                    <WalletItem
                        key={`${device.path}-${device.state.staticSessionId}`}
                        device={device}
                        selectedDeviceKey={deviceKey}
                        isSelectable={isSelectable}
                        onPress={() => onSelectDevice(device)}
                    />
                );
            })}
        </VStack>
    );
};
