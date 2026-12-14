import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDeviceStaticSessionId,
    selectIsDeviceConnected,
} from '@suite-common/device';
import { injectEnsureWalletSuiteSyncOn } from '@suite-common/suite-sync-types';
import { type DeviceKey } from '@suite-common/suite-types';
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

import {
    type HomeScreenRootState,
    selectShouldDisplaySuiteSyncAlert,
} from '../homescreenSelectors';

type NavigationProp = StackToStackCompositeNavigationProps<
    AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes,
    RootStackParamList
>;

type SuiteSyncKeysAlertProps = {
    // The wallet the alert is about, named by the caller that decided to show the alert.
    deviceKey: DeviceKey | undefined;
};

export const SuiteSyncKeysAlert = ({ deviceKey }: SuiteSyncKeysAlertProps) => {
    const { ensureWalletSuiteSyncOn } = useServices(injectEnsureWalletSuiteSyncOn);

    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, deviceKey),
    );
    const shouldDisplaySuiteSyncAlert = useSelector((state: HomeScreenRootState) =>
        selectShouldDisplaySuiteSyncAlert(state, deviceKey),
    );
    const deviceStaticSessionId = useSelector((state: DeviceRootState) =>
        selectDeviceStaticSessionId(state, deviceKey),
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
