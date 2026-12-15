import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { runDiscoveryThunk, startDiscoveryThunk } from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Button } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type PassphraseStackParamList,
    PassphraseStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useDeviceManager } from '../hooks/useDeviceManager';

type NavigationProp = StackToStackCompositeNavigationProps<
    PassphraseStackParamList,
    PassphraseStackRoutes.PassphraseForm,
    RootStackParamList
>;

type AddHiddenWalletButtonProps = {
    deviceKey: DeviceKey | undefined;
    isDisabled?: boolean;
};

export const AddHiddenWalletButton = ({ deviceKey, isDisabled }: AddHiddenWalletButtonProps) => {
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);

    const navigation = useNavigation<NavigationProp>();

    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    const { setIsDeviceManagerVisible } = useDeviceManager();

    const handleAddHiddenWallet = () => {
        if (!device) return;
        setIsDeviceManagerVisible(false);

        analytics.report({ type: events.passphraseAddHiddenWalletEvent.name });
        dispatch(
            startDiscoveryThunk({
                device,
                trigger: 'add-wallet',
                isAddingHiddenWallet: true,
                isAddingExistingWallet: false,
            }),
        );
        dispatch(runDiscoveryThunk({ device }));

        navigation.navigate(RootStackRoutes.PassphraseStack, {
            screen: PassphraseStackRoutes.PassphraseForm,
        });
    };

    return (
        <Button
            intent="neutral"
            priority="secondary"
            iconLeft="password"
            isDisabled={isDisabled}
            onPress={handleAddHiddenWallet}
            testID="@device-manager/passphrase/add"
        >
            <Translation id="deviceManager.deviceButtons.addHiddenWallet" />
        </Button>
    );
};
