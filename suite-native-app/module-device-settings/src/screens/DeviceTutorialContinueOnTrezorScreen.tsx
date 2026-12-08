import { useCallback, useRef } from 'react';

import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { showDeviceTutorialThunk } from '@suite-common/wallet-core';
import { Box } from '@suite-native/atoms';
import { ContinueOnTrezorScreenContent } from '@suite-native/device';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import { useTranslate } from '@suite-native/intl';
import {
    type DeviceTutorialStackParamList,
    type DeviceTutorialStackRoutes,
    Screen,
    ScreenHeader,
    type StackNavigationProps,
    useInterceptNativeNavigation,
} from '@suite-native/navigation';
import { useToast } from '@suite-native/toasts';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProp = StackNavigationProps<
    DeviceTutorialStackParamList,
    DeviceTutorialStackRoutes.ContinueOnTrezor
>;

type TutorialState = 'idle' | 'waitingForDevice' | 'running' | 'closed';

export const DeviceTutorialContinueOnTrezorScreen = () => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<NavigationProp>();
    const { showToast } = useToast();
    const { translate } = useTranslate();
    const tutorialStateRef = useRef<TutorialState>('idle');
    const isTutorialClosed = () => tutorialStateRef.current === 'closed';

    const leaveTutorial = useCallback(() => {
        if (navigation.canGoBack()) {
            navigation.goBack();
        }
    }, [navigation]);

    const showTutorial = useCallback(async () => {
        tutorialStateRef.current = 'waitingForDevice';

        const response = await requestPrioritizedDeviceAccess(() => {
            if (isTutorialClosed()) return undefined;
            tutorialStateRef.current = 'running';

            return dispatch(showDeviceTutorialThunk({ source: 'settings' })).unwrap();
        });

        if (isTutorialClosed()) return;
        tutorialStateRef.current = 'closed';

        if (!response.success || response.payload === 'failed') {
            showToast({ intent: 'critical', message: translate('generic.unknownError') });
        }

        leaveTutorial();
    }, [dispatch, leaveTutorial, showToast, translate]);

    useFocusEffect(
        useCallback(() => {
            if (tutorialStateRef.current === 'idle') {
                showTutorial();
            }
        }, [showTutorial]),
    );

    const closeAction = useCallback(() => {
        if (tutorialStateRef.current === 'running') {
            TrezorConnect.cancel();

            return;
        }

        tutorialStateRef.current = 'closed';
        leaveTutorial();
    }, [leaveTutorial]);

    useInterceptNativeNavigation({ onPress: closeAction });

    return (
        <Screen
            header={<ScreenHeader closeAction={closeAction} closeActionType="close" />}
            hasBottomInset={false}
            isScrollable={false}
        >
            <Box marginTop="sp8" flex={1}>
                <ContinueOnTrezorScreenContent titleTxKey="moduleDeviceSettings.deviceTutorial.continueOnTrezorTitle" />
            </Box>
        </Screen>
    );
};
