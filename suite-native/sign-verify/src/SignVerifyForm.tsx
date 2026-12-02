import { type ReactNode } from 'react';
import { useStore } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { toReadyDevice } from '@suite-common/sign-verify';
import { type SignVerifyOutcome, type SignVerifyPage } from '@suite-common/sign-verify';
import { type TrezorDeviceWithState } from '@suite-common/suite-types';
import { Button, Card, VStack } from '@suite-native/atoms';
import { useDeviceReadyEvents } from '@suite-native/device-authorization';
import { Translation } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';

import { SignVerifyTabs } from './SignVerifyTabs';

type NavigationProps = StackNavigationProps<RootStackParamList, RootStackRoutes>;

/**
 * Asks the user for the device; resolves to it when it can sign or verify now, to `undefined` when
 * it cannot and to `null` when the user backs out.
 */
export type WaitForDevice = () => Promise<TrezorDeviceWithState | undefined | null>;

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
    // Without it the open page is the only one, as when the network cannot verify.
    onPageChange?: (page: SignVerifyPage) => void;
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
    onPageChange,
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

    const submit = async () => {
        let isDeviceReady = false;

        const waitForSignVerifyDevice: WaitForDevice = async () => {
            navigation.navigate(RootStackRoutes.SignVerifyStack);
            isDeviceReady = await waitForDevice();

            // Read after waiting: the device may have connected while the user was asked for it.
            return isDeviceReady ? toReadyDevice(selectSelectedDevice(store.getState())) : null;
        };

        try {
            await getSubmitHandler(waitForSignVerifyDevice)();
        } finally {
            if (isDeviceReady) {
                navigation.goBack();
            }
        }
    };

    return (
        <VStack spacing="sp16">
            <SignVerifyTabs
                page={page}
                outcome={getOutcome({
                    isSignPage: page === 'sign',
                    isCompleted,
                    hasFailedVerification,
                })}
                onPageChange={onPageChange}
            />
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
