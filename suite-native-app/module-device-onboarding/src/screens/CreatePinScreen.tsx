import { useCallback } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceModel,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { useAlert } from '@suite-native/alerts';
import { Box, TitleHeader, VStack } from '@suite-native/atoms';
import { ConnectorImage } from '@suite-native/device';
import { DevicePinImage, usePinAction } from '@suite-native/device-authorization';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import { Screen, ScreenHeader } from '@suite-native/navigation';
import TrezorConnect from '@trezor/connect';
import { DeviceModelInternal } from '@trezor/device-utils';

import { useOnDeviceOnboardingFinishedNavigation } from '../hooks/useOnDeviceOnboardingFinishedNavigation';
import { useReportOnboardingSuccessAnalytics } from '../hooks/useReportOnboardingSuccessAnalytics';

const DEVICE_IMAGE_MAX_HEIGHT_RATIO = 0.42;
const CONNECTOR_IMAGE_MAX_HEIGHT_RATIO = 0.18;

export const CreatePinScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceModel = useSelector((state: DeviceRootState) =>
        selectDeviceModel(state, selectedDeviceKey),
    );
    const { height: windowHeight } = useWindowDimensions();

    const reportOnboardingSuccessAnalytics = useReportOnboardingSuccessAnalytics(selectedDeviceKey);

    const { showAlert } = useAlert();
    const { onDeviceOnboardingFinishedNavigation } = useOnDeviceOnboardingFinishedNavigation();

    const handlePinCreated = useCallback(() => {
        onDeviceOnboardingFinishedNavigation();
        reportOnboardingSuccessAnalytics();
    }, [onDeviceOnboardingFinishedNavigation, reportOnboardingSuccessAnalytics]);

    const handlePinCanceled = useCallback(
        (_: TxKeyPath, tryAgainAction: () => void) => {
            showAlert({
                title: (
                    <Translation id="moduleDeviceOnboarding.createPinScreen.cancelAlert.title" />
                ),
                description: (
                    <Translation id="moduleDeviceOnboarding.createPinScreen.cancelAlert.description" />
                ),
                primaryButtonTitle: (
                    <Translation id="moduleDeviceOnboarding.createPinScreen.cancelAlert.cancelButton" />
                ),
                primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
                secondaryButtonTitle: (
                    <Translation id="moduleDeviceOnboarding.createPinScreen.cancelAlert.retryButton" />
                ),
                secondaryButtonColorProps: { intent: 'critical', priority: 'secondary' },
                onPressSecondaryButton: tryAgainAction,
                onPressPrimaryButton: () => {
                    handlePinCreated();
                },
            });
        },
        [showAlert, handlePinCreated],
    );

    // Onboarding follows the selection: the entry of a device that is not remembered, and with it
    // its key, is replaced whenever the device reconnects.
    usePinAction({
        type: 'enable',
        onSuccess: handlePinCreated,
        onError: handlePinCanceled,
        deviceKey: selectedDeviceKey,
    });

    const onCancel = () => {
        TrezorConnect.cancel();
    };

    return (
        <Screen
            header={<ScreenHeader closeActionType="close" closeAction={onCancel} />}
            isScrollable={false}
            noBottomPadding={true}
            hasBottomInset={false}
        >
            <VStack flex={1} marginTop="sp32" spacing="sp24">
                <TitleHeader
                    titleVariant="headline-md"
                    title={<Translation id="moduleDeviceOnboarding.createPinScreen.title" />}
                    subtitle={<Translation id="moduleDeviceOnboarding.createPinScreen.subtitle" />}
                    textAlign="center"
                />
                <Box flex={1} justifyContent="flex-end">
                    <DevicePinImage
                        deviceModel={deviceModel || DeviceModelInternal.UNKNOWN}
                        maxHeight={windowHeight * DEVICE_IMAGE_MAX_HEIGHT_RATIO}
                    />
                    <ConnectorImage
                        deviceKey={selectedDeviceKey}
                        maxHeight={windowHeight * CONNECTOR_IMAGE_MAX_HEIGHT_RATIO}
                    />
                </Box>
            </VStack>
        </Screen>
    );
};
