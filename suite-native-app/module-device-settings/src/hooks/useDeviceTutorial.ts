import { useEffect, useRef } from 'react';

import { useNavigation } from '@react-navigation/native';

import { showDeviceTutorialThunk } from '@suite-common/wallet-core';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import { useTranslate } from '@suite-native/intl';
import {
    type DeviceTutorialStackParamList,
    type DeviceTutorialStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useToast } from '@suite-native/toasts';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProp = StackNavigationProps<
    DeviceTutorialStackParamList,
    DeviceTutorialStackRoutes.ContinueOnTrezor
>;

type TutorialState = 'idle' | 'waitingForDevice' | 'running' | 'finished' | 'abandoned';

const leaveTutorial = (navigation: NavigationProp) => {
    if (navigation.canGoBack()) {
        navigation.goBack();
    }
};

export const useDeviceTutorial = () => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<NavigationProp>();
    const { showToast } = useToast();
    const { translate } = useTranslate();
    const tutorialStateRef = useRef<TutorialState>('idle');

    useEffect(() => {
        const getTutorialState = () => tutorialStateRef.current;

        const startTutorial = async () => {
            tutorialStateRef.current = 'waitingForDevice';

            const response = await requestPrioritizedDeviceAccess(() => {
                if (getTutorialState() === 'abandoned') return undefined;
                tutorialStateRef.current = 'running';

                return dispatch(showDeviceTutorialThunk({ source: 'settings' })).unwrap();
            });

            if (getTutorialState() === 'abandoned') return;
            tutorialStateRef.current = 'finished';

            if (!response.success || response.payload === 'failed') {
                showToast({ intent: 'critical', message: translate('generic.unknownError') });
            }

            leaveTutorial(navigation);
        };

        if (getTutorialState() === 'idle') {
            startTutorial();
        }
    }, [dispatch, navigation, showToast, translate]);

    useEffect(
        () => () => {
            const tutorialState = tutorialStateRef.current;

            if (tutorialState === 'running') {
                TrezorConnect.cancel();
            }
            if (tutorialState === 'waitingForDevice' || tutorialState === 'running') {
                tutorialStateRef.current = 'abandoned';
            }
        },
        [],
    );

    const closeTutorial = () => {
        const tutorialState = tutorialStateRef.current;

        if (tutorialState === 'running') {
            TrezorConnect.cancel();
        } else if (tutorialState === 'waitingForDevice') {
            tutorialStateRef.current = 'abandoned';
            leaveTutorial(navigation);
        }
    };

    return { closeTutorial };
};
