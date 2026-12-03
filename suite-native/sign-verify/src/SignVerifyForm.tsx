import { type ReactNode } from 'react';
import { useStore } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectSelectedDevice, toReadyDevice } from '@suite-common/device';
import { type SignVerifyOutcome, type SignVerifyPage } from '@suite-common/sign-verify';
import { type TrezorDeviceWithState } from '@suite-common/suite-types';
import { Button, Card, HStack, VStack } from '@suite-native/atoms';
import { useDeviceReadyEvents } from '@suite-native/device-authorization';
import { Translation } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { DeviceError, type DeviceErrorType } from '@trezor/device';
import { type Result, err, ok } from '@trezor/type-utils';

import { OutcomeBadge } from './OutcomeBadge';

type NavigationProps = StackNavigationProps<RootStackParamList, RootStackRoutes>;

/**
 * Asks the user for the device. Resolves to `null` when the user backs out, and to an error when the
 * device came but cannot sign or verify now, e.g. it is not available.
 */
export type WaitForDevice = () => Promise<Result<TrezorDeviceWithState, DeviceErrorType> | null>;

// The code keeps the analytics `error` attribute the old unified API reported for this case.
const DeviceNotReadyError = (): DeviceErrorType => ({
    ...DeviceError('Device not connected'),
    code: 'DeviceNotConnectedError',
});

type OutcomeParams = {
    isSignPage: boolean;
    isCompleted: boolean;
    hasFailedVerification: boolean;
};

const getOutcome = ({
    isSignPage,
    isCompleted,
    hasFailedVerification,
}: OutcomeParams): SignVerifyOutcome => {
    if (isCompleted) {
        return isSignPage ? 'signed' : 'verified';
    }

    return hasFailedVerification ? 'failed' : 'idle';
};

type SignVerifyFormProps = {
    page: SignVerifyPage;
    // Signed or verified: the fields turn read-only and offer copying.
    isCompleted: boolean;
    hasFailedVerification?: boolean;
    isSubmitting: boolean;
    getSubmitHandler: (waitForDevice: WaitForDevice) => () => Promise<void>;
    onClear: () => void;
    children: ReactNode;
};

export const SignVerifyForm = ({
    page,
    isCompleted,
    hasFailedVerification = false,
    isSubmitting,
    getSubmitHandler,
    onClear,
    children,
}: SignVerifyFormProps) => {
    const navigation = useNavigation<NavigationProps>();
    const { waitForDevice } = useDeviceReadyEvents();
    const store = useStore<DeviceRootState>();
    const outcome = getOutcome({ isSignPage: page === 'sign', isCompleted, hasFailedVerification });

    const submit = async () => {
        let isDeviceConnected = false;

        const waitForSignVerifyDevice: WaitForDevice = async () => {
            navigation.navigate(RootStackRoutes.SignVerifyStack);
            isDeviceConnected = await waitForDevice();

            if (!isDeviceConnected) {
                return null;
            }

            // Read after waiting: the device may have connected while the user was asked for it.
            const device = toReadyDevice(selectSelectedDevice(store.getState()));

            return device !== undefined ? ok(device) : err(DeviceNotReadyError());
        };

        try {
            await getSubmitHandler(waitForSignVerifyDevice)();
        } finally {
            if (isDeviceConnected) {
                navigation.goBack();
            }
        }
    };

    return (
        <VStack spacing="sp16">
            {outcome !== 'idle' && (
                <HStack justifyContent="flex-end">
                    <OutcomeBadge outcome={outcome} />
                </HStack>
            )}
            <Card>
                <VStack spacing="sp16">
                    {children}
                    {isCompleted ? (
                        <Button onPress={onClear} intent="neutral" priority="secondary">
                            <Translation id="signAndVerify.buttons.clear" />
                        </Button>
                    ) : (
                        <Button onPress={submit} isLoading={isSubmitting}>
                            <Translation
                                id={
                                    page === 'sign'
                                        ? 'signAndVerify.buttons.sign'
                                        : 'signAndVerify.buttons.verify'
                                }
                            />
                        </Button>
                    )}
                </VStack>
            </Card>
        </VStack>
    );
};
