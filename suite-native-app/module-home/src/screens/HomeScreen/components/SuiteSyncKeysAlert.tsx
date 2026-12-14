import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDeviceStaticSessionId,
    selectIsDeviceConnected,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { injectEnsureWalletSuiteSyncOn } from '@suite-common/suite-sync-types';
import { AnimatedBannerFull } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { useSuiteSyncErrorHandler } from '@suite-native/suite-sync';
import { useServices } from '@trezor/dependency-injection';

import { selectShouldDisplaySuiteSyncAlert } from '../homescreenSelectors';

type NavigationProp = StackToStackCompositeNavigationProps<
    AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes,
    RootStackParamList
>;

export const SuiteSyncKeysAlert = () => {
    const { ensureWalletSuiteSyncOn } = useServices(injectEnsureWalletSuiteSyncOn);

    // TODO(device-key): Name the wallet this alert is about and read `isDeviceConnected` and
    // `deviceStaticSessionId` from it, so allowSuiteSyncForWallet does not follow the selection.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, selectedDeviceKey),
    );
    const shouldDisplaySuiteSyncAlert = useSelector(selectShouldDisplaySuiteSyncAlert);
    const deviceStaticSessionId = useSelector((state: DeviceRootState) =>
        selectDeviceStaticSessionId(state, selectedDeviceKey),
    );
    const { handleSuiteSyncError } = useSuiteSyncErrorHandler();

    const navigation = useNavigation<NavigationProp>();

    const allowSuiteSyncForWallet = useCallback(async () => {
        if (!deviceStaticSessionId) return;

        if (!isDeviceConnected) {
            navigation.navigate(RootStackRoutes.AuthorizeDeviceStack, {
                screen: AuthorizeDeviceStackRoutes.DeviceConnectionGuard,
            });
        } else {
            const result = await ensureWalletSuiteSyncOn({
                deviceStaticSessionId,
                isWriteMode: false,
            });

            if (!result.success) {
                handleSuiteSyncError(result.error);
            }
        }
    }, [
        deviceStaticSessionId,
        ensureWalletSuiteSyncOn,
        handleSuiteSyncError,
        isDeviceConnected,
        navigation,
    ]);

    if (!shouldDisplaySuiteSyncAlert) return null;

    return (
        <AnimatedBannerFull
            intent="info"
            title={<Translation id="moduleHome.suiteSyncAlert.title" />}
            description={
                <Translation
                    id={
                        isDeviceConnected
                            ? 'moduleHome.suiteSyncAlert.description'
                            : 'moduleHome.suiteSyncAlert.connectDescription'
                    }
                />
            }
            primaryButtonLabel={
                <Translation
                    id={
                        isDeviceConnected
                            ? 'moduleHome.suiteSyncAlert.button'
                            : 'moduleHome.suiteSyncAlert.connectButton'
                    }
                />
            }
            onPressPrimaryButton={allowSuiteSyncForWallet}
        />
    );
};
