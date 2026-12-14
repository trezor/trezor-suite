import { useRef, useState } from 'react';
import { View, type ViewInstance } from 'react-native';
import { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    getPassphraseMaxLength,
    selectDeviceByKey,
    selectHasDevicePassphraseEntryCapability,
} from '@suite-common/device';
import { submitPassphraseThunk } from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { AnimatedView, Button, Card, TextDivider, VStack } from '@suite-native/atoms';
import {
    selectPassphraseRequestDeviceKey,
    selectPassphraseRequestId,
} from '@suite-native/device-authorization';
import { Form, SecureTextInputField, useForm } from '@suite-native/forms';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import {
    type PassphraseFormContext,
    type PassphraseFormValues,
    passphraseFormSchema,
} from '../passphraseSchema';
import { EnterPassphraseOnTrezorButton } from './EnterPassphraseOnTrezorButton';
import { NoPassphraseButton } from './NoPassphraseButton';

const FORM_CARD_PADDING = 12;

type PassphraseFormProps = {
    onFocus?: () => void;
    inputLabel: string;
    noPassphraseEnabled?: boolean;
    onAfterSubmit?: () => void;
};

const cardStyle = prepareNativeStyle(_ => ({
    padding: FORM_CARD_PADDING,
}));

export const PassphraseForm = ({
    inputLabel,
    onFocus,
    noPassphraseEnabled,
    onAfterSubmit,
}: PassphraseFormProps) => {
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const formWrapperView = useRef<ViewInstance>(null);

    const [isInputFocused, setIsInputFocused] = useState(false);

    const { applyStyle } = useNativeStyles();

    // The device that asks for the passphrase, which need not be the selected one.
    const deviceKey = useSelector(selectPassphraseRequestDeviceKey);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const requestId = useSelector(selectPassphraseRequestId);
    const hasDevicePassphraseEntryCapability = useSelector((state: DeviceRootState) =>
        selectHasDevicePassphraseEntryCapability(state, deviceKey),
    );

    const passphraseMaxLength = getPassphraseMaxLength(device);

    const form = useForm<PassphraseFormValues, PassphraseFormContext>({
        validation: passphraseFormSchema,
        context: { passphraseMaxLength },
        mode: 'onSubmit',
        defaultValues: {
            passphrase: '',
        },
    });

    const {
        handleSubmit,
        formState: { isDirty },
        reset,
    } = form;

    const handleCreateHiddenWallet = handleSubmit(({ passphrase }) => {
        if (!device) return;
        dispatch(
            submitPassphraseThunk({ device, passphrase, passphraseOnDevice: false, requestId }),
        );
        // Reset values so when user comes back to this screen,
        // it's clean (for example if try again is triggered later in the flow)
        reset();
        onAfterSubmit?.();
    });

    const handleFocusInput = () => {
        analytics.report({ type: events.passphraseEnterInAppEvent.name });
        setIsInputFocused(true);
        onFocus?.();
    };

    return (
        <Form form={form}>
            <View ref={formWrapperView}>
                <Card style={applyStyle(cardStyle)}>
                    <VStack spacing="sp16">
                        <SecureTextInputField
                            label={inputLabel}
                            name="passphrase"
                            maxLength={passphraseMaxLength}
                            accessibilityLabel="passphrase input"
                            autoCapitalize="none"
                            onFocus={handleFocusInput}
                            onBlur={() => setIsInputFocused(false)}
                            testID="@passphrase/passphraseInput"
                        />
                        {(isInputFocused || isDirty) && (
                            <AnimatedView entering={FadeIn} exiting={FadeOut}>
                                <Button
                                    accessibilityRole="button"
                                    accessibilityLabel="confirm passphrase"
                                    onPress={() => handleCreateHiddenWallet()}
                                    testID="@passphrase/confirmButton"
                                >
                                    <Translation id="generic.buttons.confirm" />
                                </Button>
                            </AnimatedView>
                        )}
                        {!isDirty && !isInputFocused && hasDevicePassphraseEntryCapability && (
                            <AnimatedView entering={FadeIn} exiting={FadeOut}>
                                <VStack>
                                    <TextDivider
                                        title="generic.orSeparator"
                                        horizontalMargin={FORM_CARD_PADDING}
                                    />
                                    <EnterPassphraseOnTrezorButton />
                                    {noPassphraseEnabled && <NoPassphraseButton />}
                                </VStack>
                            </AnimatedView>
                        )}
                    </VStack>
                </Card>
            </View>
        </Form>
    );
};
