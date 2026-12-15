import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { Box, Button, Text, TitleHeader, VStack } from '@suite-native/atoms';
import { Form, TextInputField } from '@suite-native/forms';
import { Translation } from '@suite-native/intl';
import { Screen, ScreenHeader } from '@suite-native/navigation';

import { MAX_LENGTH, useChangeDeviceName } from '../hooks/useChangeDeviceName';

export const DeviceNameScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { form, device, hintMessage, deviceNameValue, onSubmit, isSubmittable } =
        useChangeDeviceName(selectedDeviceKey);

    return (
        <Form form={form}>
            <Screen
                header={<ScreenHeader closeActionType="close" />}
                footer={
                    <Box marginHorizontal="sp16" marginBottom="sp16">
                        {isSubmittable && (
                            <Button onPress={() => onSubmit()} testID="@device-name/submit-button">
                                <Translation id="moduleDeviceSettings.changeDeviceName.submitButton" />
                            </Button>
                        )}
                    </Box>
                }
            >
                <VStack marginTop="sp32" spacing="sp32">
                    <TitleHeader
                        title={<Translation id="moduleDeviceSettings.changeDeviceName.title" />}
                        titleVariant="headline-md"
                    />
                    <VStack>
                        <TextInputField
                            //  eslint-disable-next-line jsx-a11y/no-autofocus
                            autoFocus
                            labelType="noLabel"
                            placeholder={device?.name || ''}
                            name="deviceName"
                            autoCorrect={false}
                            keyboardType="ascii-capable"
                            testID="@device-name/input"
                            accessibilityLabel="device name input"
                            hint={hintMessage || ''}
                            maxLength={MAX_LENGTH}
                            rightIcon={
                                <Text variant="body-md" color="contentSecondary">
                                    {`${deviceNameValue.length}/${MAX_LENGTH}`}
                                </Text>
                            }
                        />
                    </VStack>
                </VStack>
            </Screen>
        </Form>
    );
};
